import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";
import { SentOffer } from "../../domain/sale-offer-verification/sent-offer";
import { SaleOfferFollowUpPolicy } from "../../domain/sale-offer-follow-up/sale-offer-follow-up-policy";
import { FollowUpStep } from "../../domain/sale-offer-follow-up/follow-up-step";
import {
    ENDED_TRADE_PHASES,
    SaleTradePhase,
    UNSOLD_TRADE_PHASES,
} from "../../domain/sale-offer-follow-up/sale-trade-phase";
import { Sale } from "../../domain/sale-offer/sale";
import type { SaleTradeDTO, SaleTradesGateway } from "../sale-trades.gateway";
import type { SaleOffersGateway } from "../sale-offers.gateway";
import type { SaleClock } from "../sale-clock";
import type { ReportedPhase, SaleOfferWatch, WatchedSaleOffer } from "../sale-offer-watch";
import { SALE_ALERT, SALE_LOG_EVENTS } from "../sale.log-events";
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
const NO_LONGER_LISTED = "no_longer_listed";
const API_KEY_SCAM = "possible_api_key_scam";
const ASK_SUPPORT_TO_CANCEL =
    "The buyer didn't accept in time, so the bot cancelled the Steam offer. " +
    "Ask CSGOEmpire's support to cancel the sale before you list the item again.";

type StepAction = (check: SaleCheck) => Promise<void>;

const CANCEL_REASONS: Partial<Record<SaleTradePhase, SaleCancellationReason>> = {
    [SaleTradePhase.CANCELLED]: SaleCancellationReason.TRADE_CANCELLED_ON_CSG,
    [SaleTradePhase.TIMED_OUT]: SaleCancellationReason.TRADE_TIMED_OUT_ON_CSG,
    [SaleTradePhase.COMPLETED]: SaleCancellationReason.BUYER_DID_NOT_ACCEPT,
};

export class CheckSaleOfferCommandHandler implements CommandHandler<CheckSaleOfferCommand> {
    static readonly MIN_MISS_GAP_MS = 3 * MS_IN_MINUTE;
    private static readonly CANCELLED_BY_US = null;
    private readonly actions: Record<FollowUpStep, StepAction> = {
        [FollowUpStep.ANNOUNCE_ACCEPTED]: (check) => this.announceAccepted(check),
        [FollowUpStep.CANCEL_OFFER]: (check) => this.cancelOffer(check),
        [FollowUpStep.FINISH_CANCEL]: (check) => this.finishCancel(check),
        [FollowUpStep.RESEND]: (check) => this.resender.resend(check),
        [FollowUpStep.RESUME_SEND]: (check) => this.resender.resume(check),
        [FollowUpStep.ALERT_UNKNOWN_CANCEL]: (check) => this.alertUnknownCancel(check),
        [FollowUpStep.ALERT_DECLINED_OFFER]: (check) => this.alertDeclined(check),
        [FollowUpStep.TOO_LATE_TO_RESEND]: (check) => this.giveUpTooLate(check),
        [FollowUpStep.STOP]: (check) => this.stop(check),
        [FollowUpStep.WAIT]: (check) => this.keepFollowing(check),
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
            await this.runQueued(depositId);
        }
    }

    private async check(watched: WatchedSaleOffer): Promise<void> {
        if (this.ports.watch.find(watched.depositId)?.tradeOfferId !== watched.tradeOfferId) return;
        const offer = SentOffer.create(await this.ports.offers.getSent(watched.accountId, watched.tradeOfferId));
        const trade = this.isEndKnownFor(offer, watched.depositId) ? undefined : await this.readTrade(watched);
        const pushed = this.ports.watch.reportedPhaseOf(watched.depositId);
        const phase = this.knownEndOf(watched.depositId) ?? trade?.phase;
        const step = SaleOfferFollowUpPolicy.decide({
            offerStatus: offer.getStatus(),
            tradePhase: phase,
            tooLateToSend: this.isTooLateToSend(trade),
            tradeSurelyGone: this.isSurelyGone(watched.depositId, trade, pushed),
            deadlinePassed: this.ports.watch.hasDeadlinePassed(watched.depositId),
            cancelTried: this.failedCancels.has(watched.tradeOfferId),
        });
        await this.actions[step]({ watched, offer, trade, phase });
    }

    private isEndKnownFor(offer: SentOffer, depositId: number): boolean {
        const end = this.knownEndOf(depositId);
        if (!offer.isOpen()) return end !== undefined;
        return SaleOfferFollowUpPolicy.isSettled(end, this.ports.watch.hasDeadlinePassed(depositId));
    }

    private async readTrade({ depositId }: WatchedSaleOffer): Promise<SaleTradeDTO | undefined> {
        const trade = await this.ports.trades.findSaleTrade(depositId);
        if (!trade) return undefined;
        this.ports.watch.reportPhase(depositId, trade.phase);
        if (trade.expiresAt !== undefined) this.ports.watch.reportDeadline(depositId, Date.parse(trade.expiresAt));
        return trade;
    }

    private knownEndOf(depositId: number): SaleTradePhase | undefined {
        const pushed = this.ports.watch.reportedPhaseOf(depositId);
        return pushed && ENDED_TRADE_PHASES.includes(pushed.phase) ? pushed.phase : undefined;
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
        this.logger.info(SALE_LOG_EVENTS.OFFER_ACCEPTED, this.describe(watched));
        if (phase && UNSOLD_TRADE_PHASES.includes(phase))
            this.logger.error(SALE_LOG_EVENTS.ACCEPTED_AFTER_TRADE_ENDED, this.alert(watched, { phase }));
    }

    private async cancelOffer(check: SaleCheck): Promise<void> {
        const { watched } = check;
        await this.ports.offers.cancel(watched.accountId, watched.tradeOfferId).catch((error: unknown) => {
            this.alertCancelFailed(watched, error);
            throw error;
        });
        await this.finishCancel(check);
    }

    private alertCancelFailed(watched: WatchedSaleOffer, error: unknown): void {
        if (this.failedCancels.has(watched.tradeOfferId)) return;
        this.failedCancels.add(watched.tradeOfferId);
        this.logger.error(SALE_LOG_EVENTS.CANCEL_FAILED, this.alert(watched), error);
    }

    private async finishCancel({ watched, phase }: SaleCheck): Promise<void> {
        const reason = (phase && CANCEL_REASONS[phase]) ?? SaleCancellationReason.TRADE_NO_LONGER_LISTED;
        this.ports.watch.unwatch(watched);
        this.reportCancel(watched, reason);
        const reportedAt = CheckSaleOfferCommandHandler.CANCELLED_BY_US;
        await this.eventBus.publish([new SaleOfferCancelledEvent({ ...watched, reason, reportedAt })]);
    }

    private async keepFollowing({ watched }: SaleCheck): Promise<void> {
        this.failedCancels.delete(watched.tradeOfferId);
    }

    private reportCancel(watched: WatchedSaleOffer, reason: SaleCancellationReason): void {
        const event = SALE_LOG_EVENTS.OFFER_CANCELLED;
        if (reason === SaleCancellationReason.BUYER_DID_NOT_ACCEPT)
            return this.logger.error(event, this.alert(watched, { reason, nextStep: ASK_SUPPORT_TO_CANCEL }));
        if (reason === SaleCancellationReason.TRADE_NO_LONGER_LISTED)
            return this.logger.error(event, this.alert(watched, { reason }));
        this.logger.info(event, { ...this.describe(watched), reason });
    }

    private describe(watched: WatchedSaleOffer) {
        return { depositId: watched.depositId, tradeOfferId: watched.tradeOfferId, accountId: watched.accountId };
    }

    private alert(watched: WatchedSaleOffer, fields: Record<string, unknown> = {}) {
        return { ...this.describe(watched), ...fields, alert: SALE_ALERT };
    }

    private async alertUnknownCancel({ watched, offer }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.error(
            SALE_LOG_EVENTS.CANCELLED_BY_UNKNOWN,
            this.alert(watched, { offerStatus: offer.getStatus(), suspicion: API_KEY_SCAM }),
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
            SALE_LOG_EVENTS.DECLINED_NO_RESEND,
            this.alert(watched, { deadline: trade?.expiresAt ?? UNKNOWN_DEADLINE }),
        );
    }

    private async giveUpTooLate({ watched }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.error(SALE_LOG_EVENTS.TOO_LATE_TO_RESEND, this.alert(watched));
    }

    private async stop({ watched, offer, phase }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.info(SALE_LOG_EVENTS.FOLLOW_STOPPED, {
            ...this.describe(watched),
            offerStatus: offer.getStatus(),
            tradePhase: phase ?? NO_LONGER_LISTED,
        });
    }
}
