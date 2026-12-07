import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";
import { SentOffer } from "../../domain/sale-offer-verification/sent-offer";
import { SaleOfferFollowUp } from "../../domain/sale-offer-follow-up/sale-offer-follow-up";
import { FollowUpStep } from "../../domain/sale-offer-follow-up/follow-up-step";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import { Sale } from "../../domain/sale-offer/sale";
import type { SaleTradeDTO, SaleTradesGateway } from "../sale-trades.gateway";
import type { SaleOffersGateway } from "../sale-offers.gateway";
import type { SaleClock } from "../sale-clock";
import type { SaleOfferWatch, WatchedSaleOffer } from "../sale-offer-watch";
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

type StepAction = (check: SaleCheck) => Promise<void>;

const CSG_CANCELLATIONS: Partial<Record<SaleTradePhase, SaleCancellationReason>> = {
    [SaleTradePhase.CANCELLED]: SaleCancellationReason.TRADE_CANCELLED_ON_CSG,
    [SaleTradePhase.TIMED_OUT]: SaleCancellationReason.TRADE_TIMED_OUT_ON_CSG,
};

export class CheckSaleOfferCommandHandler implements CommandHandler<CheckSaleOfferCommand> {
    private readonly actions: Record<FollowUpStep, StepAction> = {
        [FollowUpStep.ANNOUNCE_ACCEPTED]: (check) => this.announceAccepted(check),
        [FollowUpStep.CANCEL_OFFER]: (check) => this.cancelOffer(check),
        [FollowUpStep.RESEND]: (check) => this.resender.resend(check),
        [FollowUpStep.RESUME_SEND]: (check) => this.resender.resume(check),
        [FollowUpStep.ALERT_UNKNOWN_CANCEL]: (check) => this.alertUnknownCancel(check),
        [FollowUpStep.TOO_LATE_TO_RESEND]: (check) => this.giveUpTooLate(check),
        [FollowUpStep.STOP]: (check) => this.stop(check),
        [FollowUpStep.WAIT]: () => Promise.resolve(),
    };

    private readonly failedCancels = new Set<string>();
    private readonly inProgress = new Set<number>();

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
        if (this.inProgress.has(depositId)) return;
        this.inProgress.add(depositId);
        try {
            await this.check(command);
        } finally {
            this.inProgress.delete(depositId);
        }
    }

    private async check(command: CheckSaleOfferCommand): Promise<void> {
        const watched = command.toIdentity();
        if (this.ports.watch.find(watched.depositId)?.tradeOfferId !== watched.tradeOfferId) return;
        const offer = SentOffer.create(await this.ports.offers.getSent(watched.accountId, watched.tradeOfferId));
        const trade = this.withReportedEnd(await this.ports.trades.findSaleTrade(watched.depositId), command);
        const step = SaleOfferFollowUp.decide({
            offerStatus: offer.getStatus(),
            tradePhase: trade?.phase,
            tooLateToSend: this.isTooLateToSend(trade),
        });
        await this.actions[step]({ watched, offer, trade });
    }

    private withReportedEnd(trade: SaleTradeDTO | undefined, { reportedEnd }: CheckSaleOfferCommand) {
        return trade && reportedEnd ? { ...trade, phase: reportedEnd } : trade;
    }

    private isTooLateToSend(trade?: SaleTradeDTO): boolean {
        if (trade?.expiresAt === undefined) return true;
        return this.ports.clock.now() >= Date.parse(trade.expiresAt) - Sale.SEND_MARGIN_MS;
    }

    private async announceAccepted({ watched, trade }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        await this.eventBus.publish([new SaleOfferAcceptedEvent(watched)]);
        this.logger.log(`The buyer accepted sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}"`);
        if (trade && CSG_CANCELLATIONS[trade.phase])
            this.logger.error(
                `${SALE_ALERT} Sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" was accepted after CSGOEmpire ended the trade (${trade.phase})`,
            );
    }

    private async cancelOffer({ watched, trade }: SaleCheck): Promise<void> {
        const reason = trade ? CSG_CANCELLATIONS[trade.phase] : SaleCancellationReason.TRADE_NO_LONGER_LISTED;
        if (!reason) return;
        await this.ports.offers.cancel(watched.accountId, watched.tradeOfferId).catch((error: unknown) => {
            this.alertCancelFailed(watched, error);
            throw error;
        });
        this.ports.watch.unwatch(watched);
        this.reportCancel(watched, trade);
        await this.eventBus.publish([new SaleOfferCancelledEvent({ ...watched, reason })]);
    }

    private alertCancelFailed(watched: WatchedSaleOffer, error: unknown): void {
        if (this.failedCancels.has(watched.tradeOfferId)) return;
        this.failedCancels.add(watched.tradeOfferId);
        const reason = error instanceof Error ? error.message : String(error);
        this.logger.error(
            `${SALE_ALERT} Could not cancel open sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" after CSGOEmpire ended the trade; retrying: ${reason}`,
        );
    }

    private reportCancel(watched: WatchedSaleOffer, trade?: SaleTradeDTO): void {
        const offer = `sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}"`;
        if (trade) return this.logger.log(`Cancelled ${offer}: CSGOEmpire ${trade.phase} the trade`);
        this.logger.error(`${SALE_ALERT} Cancelled open ${offer}: CSGOEmpire no longer lists the trade`);
    }

    private async alertUnknownCancel({ watched, offer }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.error(
            `${SALE_ALERT} Security: sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" ended as ${offer.getStatus()} and not by us (possible API-key scam); not re-sending`,
        );
        await this.eventBus.publish([
            new SaleOfferCancelledEvent({ ...watched, reason: SaleCancellationReason.CANCELLED_BY_UNKNOWN_PARTY }),
        ]);
    }

    private async giveUpTooLate({ watched }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.error(
            `${SALE_ALERT} The buyer declined sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}" too close to the deadline to send it again`,
        );
    }

    private async stop({ watched, offer, trade }: SaleCheck): Promise<void> {
        this.ports.watch.unwatch(watched);
        this.logger.log(
            `Stopped following sale offer "${watched.tradeOfferId}" of deposit "${watched.depositId}": offer ${offer.getStatus()}, trade ${trade?.phase ?? "no longer listed"}`,
        );
    }
}
