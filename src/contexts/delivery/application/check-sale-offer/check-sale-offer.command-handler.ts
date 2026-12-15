import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";
import { SentOffer } from "../../domain/sale-offer-verification/sent-offer";
import { SaleOfferFollowUpPolicy } from "../../domain/sale-offer-follow-up/sale-offer-follow-up-policy";
import { FollowUpStep } from "../../domain/sale-offer-follow-up/follow-up-step";
import { ENDED_TRADE_PHASES, SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import { Sale } from "../../domain/sale-offer/sale";
import type { SaleTradeDTO, SaleTradesGateway } from "../sale-trades.gateway";
import type { SaleOffersGateway } from "../sale-offers.gateway";
import type { SaleClock } from "../sale-clock";
import type { ReportedPhase, SaleOfferWatch, WatchedSaleOffer } from "../sale-offer-watch";
import { SALE_ALERT } from "../send-sale-offer/send-sale-offer.command-handler";
import type { SaleResender } from "./sale-resender";
import type { SaleCheck } from "./sale-check";
import { CheckSaleOfferCommand } from "./check-sale-offer.command";

export type SaleCheckPorts = {
    trades: SaleTradesGateway;
    offers: SaleOffersGateway;
    clock: SaleClock;
    watch: SaleOfferWatch;
};

const MS_IN_MINUTE = 60_000;
const UNKNOWN_DEADLINE = "unknown";

type StepAction = (check: SaleCheck) => Promise<void>;

const CSG_CANCELLATIONS: Partial<Record<SaleTradePhase, SaleCancellationReason>> = {
    [SaleTradePhase.CANCELLED]: SaleCancellationReason.TRADE_CANCELLED_ON_CSG,
    [SaleTradePhase.TIMED_OUT]: SaleCancellationReason.TRADE_TIMED_OUT_ON_CSG,
};

export class CheckSaleOfferCommandHandler implements CommandHandler<CheckSaleOfferCommand> {
    static readonly MIN_MISS_GAP_MS = 3 * MS_IN_MINUTE;
    private static readonly CANCELLED_BY_US = null;
    private readonly actions: Record<FollowUpStep, StepAction> = {
        [FollowUpStep.ANNOUNCE_ACCEPTED]: (check) => this.announceAccepted(check),
        [FollowUpStep.CANCEL_OFFER]: (check) => this.cancelOffer(check),
        [FollowUpStep.RESEND]: (check) => this.resender.resend(check),
        [FollowUpStep.RESUME_SEND]: (check) => this.resender.resume(check),
        [FollowUpStep.ALERT_UNKNOWN_CANCEL]: (check) => this.alertUnknownCancel(check),
        [FollowUpStep.ALERT_DECLINED_OFFER]: (check) => this.alertDeclined(check),
        [FollowUpStep.TOO_LATE_TO_RESEND]: (check) => this.giveUpTooLate(check),
        [FollowUpStep.STOP]: (check) => this.stop(check),
        [FollowUpStep.WAIT]: () => Promise.resolve(),
    };

    private readonly failedCancels = new Set<string>();
    private readonly inProgress = new Set<number>();
    private readonly queued = new Map<number, CheckSaleOfferCommand>();
    private readonly firstMisses = new Map<number, number>();
    private readonly declineAlerts = new Set<string>();

    constructor(
        private readonly ports: SaleCheckPorts,
        private readonly resender: SaleResender,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return CheckSaleOfferCommand.COMMAND_NAME;
    }

    async handle(command: CheckSaleOfferCommand): Promise<void> {
        const { depositId } = command;
        if (this.inProgress.has(depositId)) {
            this.queued.set(depositId, command);
            return;
        }
        this.inProgress.add(depositId);
        try {
            await this.check(command.toIdentity());
        } finally {
            this.inProgress.delete(depositId);
        }
        await this.runQueued(depositId);
    }

    private async check(watched: WatchedSaleOffer): Promise<void> {
        if (this.ports.watch.find(watched.depositId)?.tradeOfferId !== watched.tradeOfferId) return;
        const offer = SentOffer.create(await this.ports.offers.getSent(watched.accountId, watched.tradeOfferId));
        const trade = await this.ports.trades.findSaleTrade(watched.depositId);
        const pushed = this.ports.watch.reportedPhaseOf(watched.depositId);
        const pushedEnd = pushed && ENDED_TRADE_PHASES.includes(pushed.phase) ? pushed.phase : undefined;
        const phase = pushedEnd ?? trade?.phase;
        const step = SaleOfferFollowUpPolicy.decide({
            offerStatus: offer.getStatus(),
            tradePhase: phase,
            tooLateToSend: this.isTooLateToSend(trade),
            tradeSurelyGone: this.isSurelyGone(watched.depositId, trade, pushed),
        });
        await this.actions[step]({ watched, offer, trade, phase });
    }

    private isSurelyGone(depositId: number, trade?: SaleTradeDTO, pushed?: ReportedPhase): boolean {
        if (trade) {
            this.firstMisses.delete(depositId);
            return false;
        }
        const now = this.ports.clock.now();
        const firstMiss = this.firstMisses.get(depositId) ?? now;
        this.firstMisses.set(depositId, firstMiss);
        const pushedActive = pushed !== undefined && !ENDED_TRADE_PHASES.includes(pushed.phase);
        const gapStart = pushedActive ? Math.max(firstMiss, pushed.reportedAt) : firstMiss;
        return now - gapStart >= CheckSaleOfferCommandHandler.MIN_MISS_GAP_MS;
    }

    private async runQueued(depositId: number): Promise<void> {
        const queued = this.queued.get(depositId);
        if (!queued) return;
        this.queued.delete(depositId);
        await this.handle(queued);
    }

    private isTooLateToSend(trade?: SaleTradeDTO): boolean {
        if (trade?.expiresAt === undefined) return true;
        return this.ports.clock.now() >= Date.parse(trade.expiresAt) - Sale.SEND_MARGIN_MS;
    }

    private async announceAccepted({ watched, offer, phase }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        await this.eventBus.publish([new SaleOfferAcceptedEvent({ ...watched, reportedAt: offer.getUpdatedAt() })]);
        this.logger.log(`The buyer accepted sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}"`);
        if (phase && CSG_CANCELLATIONS[phase])
            this.logger.error(
                `${SALE_ALERT} Sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" was accepted after CSGOEmpire ended the trade (${phase})`,
            );
    }

    private async cancelOffer({ watched, phase }: SaleCheck): Promise<void> {
        const reason = phase ? CSG_CANCELLATIONS[phase] : SaleCancellationReason.TRADE_NO_LONGER_LISTED;
        if (!reason) return;
        await this.ports.offers.cancel(watched.accountId, watched.tradeOfferId).catch((error: unknown) => {
            this.alertCancelFailed(watched, error);
            throw error;
        });
        this.ports.watch.unwatch(watched);
        this.reportCancel(watched, phase);
        const reportedAt = CheckSaleOfferCommandHandler.CANCELLED_BY_US;
        await this.eventBus.publish([new SaleOfferCancelledEvent({ ...watched, reason, reportedAt })]);
    }

    private alertCancelFailed(watched: WatchedSaleOffer, error: unknown): void {
        if (this.failedCancels.has(watched.tradeOfferId)) return;
        this.failedCancels.add(watched.tradeOfferId);
        const reason = error instanceof Error ? error.message : String(error);
        this.logger.error(
            `${SALE_ALERT} Could not cancel open sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" after CSGOEmpire ended the trade; retrying: ${reason}`,
        );
    }

    private reportCancel(watched: WatchedSaleOffer, phase?: SaleTradePhase): void {
        const offer = `sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}"`;
        if (phase) return this.logger.log(`Cancelled ${offer}: CSGOEmpire ${phase} the trade`);
        this.logger.error(`${SALE_ALERT} Cancelled open ${offer}: CSGOEmpire no longer lists the trade`);
    }

    private async alertUnknownCancel({ watched, offer }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.error(
            `${SALE_ALERT} Security: sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" ended as ${offer.getStatus()} and not by us (possible API-key scam); not re-sending`,
        );
        await this.eventBus.publish([
            new SaleOfferCancelledEvent({
                ...watched,
                reason: SaleCancellationReason.CANCELLED_BY_UNKNOWN_PARTY,
                reportedAt: offer.getUpdatedAt(),
            }),
        ]);
    }

    private async alertDeclined({ watched, trade }: SaleCheck): Promise<void> {
        if (this.declineAlerts.has(watched.tradeOfferId)) return;
        this.declineAlerts.add(watched.tradeOfferId);
        this.logger.error(
            `${SALE_ALERT} The buyer declined sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" but CSGOEmpire does not ask for a new one; check the trade on CSGOEmpire before the deadline ${trade?.expiresAt ?? UNKNOWN_DEADLINE}`,
        );
    }

    private async giveUpTooLate({ watched }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.error(
            `${SALE_ALERT} The buyer declined sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" too close to the deadline to send it again`,
        );
    }

    private async stop({ watched, offer, phase }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.log(
            `Stopped following sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}": offer ${offer.getStatus()}, trade ${phase ?? "no longer listed"}`,
        );
    }
}
