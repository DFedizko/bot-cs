import { SALE_ALERT, SALE_LOG_EVENTS } from "../sale.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import { DomainError } from "@/packages/error/domain-error";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { Sale } from "../../domain/sale-offer/sale";
import { SentOffer } from "../../domain/sale-offer-verification/sent-offer";
import { PriorSaleOffers } from "../../domain/sale-offer-verification/prior-sale-offers";
import { PriorOfferBlock } from "../../domain/sale-offer-verification/prior-offer-block";
import { SaleOfferVerificationPolicy } from "../../domain/sale-offer-verification/sale-offer-verification-policy";
import type { SaleTradesGateway } from "../sale-trades.gateway";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import { SENT_OFFERS_LOOKBACK_MS, type SaleOffersGateway } from "../sale-offers.gateway";
import type { SaleInventoryGateway } from "./sale-inventory.gateway";
import type { SaleClock } from "../sale-clock";
import { SendSaleOfferCommand } from "./send-sale-offer.command";
import { SaleOfferNotSentEvent } from "./sale-offer-not-sent.event";
import { SaleOfferNotSentReason } from "./sale-offer-not-sent-reason";

type Refusal = { reason: SaleOfferNotSentReason; details: string[] };

export type SaleOfferPorts = {
    trades: SaleTradesGateway;
    offers: SaleOffersGateway;
    inventory: SaleInventoryGateway;
    clock: SaleClock;
};

const QUIET_REASONS: readonly SaleOfferNotSentReason[] = [
    SaleOfferNotSentReason.TRADE_NOT_WAITING,
    SaleOfferNotSentReason.ALREADY_DELIVERED,
    SaleOfferNotSentReason.PREVIOUS_OFFER_DECLINED,
];
const BLOCK_REASONS: Record<PriorOfferBlock, SaleOfferNotSentReason> = {
    [PriorOfferBlock.SUSPICIOUS_OFFER]: SaleOfferNotSentReason.SUSPICIOUS_OFFER,
    [PriorOfferBlock.ALREADY_DELIVERED]: SaleOfferNotSentReason.ALREADY_DELIVERED,
    [PriorOfferBlock.PREVIOUS_OFFER_CLOSED]: SaleOfferNotSentReason.PREVIOUS_OFFER_CLOSED,
    [PriorOfferBlock.SEVERAL_OPEN_OFFERS]: SaleOfferNotSentReason.SEVERAL_OPEN_OFFERS,
    [PriorOfferBlock.PREVIOUS_OFFER_DECLINED]: SaleOfferNotSentReason.PREVIOUS_OFFER_DECLINED,
    [PriorOfferBlock.RESEND_LIMIT_REACHED]: SaleOfferNotSentReason.RESEND_LIMIT_REACHED,
    [PriorOfferBlock.REPLACED_OFFER_NOT_DECLINED]: SaleOfferNotSentReason.REPLACED_OFFER_NOT_DECLINED,
};

export class SendSaleOfferCommandHandler implements CommandHandler<SendSaleOfferCommand> {
    private readonly inProgress = new Set<number>();
    private readonly sentOfferIds = new Map<number, string>();

    constructor(
        private readonly ports: SaleOfferPorts,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return SendSaleOfferCommand.COMMAND_NAME;
    }

    async handle(command: SendSaleOfferCommand): Promise<void> {
        if (this.inProgress.has(command.depositId))
            return this.logger.debug(SALE_LOG_EVENTS.SEND_IN_PROGRESS, { depositId: command.depositId });
        this.inProgress.add(command.depositId);
        try {
            await this.sendFor(command);
        } catch (error) {
            await this.report(command, this.refusalFor(error));
        } finally {
            this.inProgress.delete(command.depositId);
        }
    }

    private async sendFor(command: SendSaleOfferCommand): Promise<void> {
        const sale = await this.verifySale(Sale.create(command.toProps()));
        if (!(sale instanceof Sale)) return this.report(command, sale);
        const offerId = await this.resumeOrSend(sale, command.replacesOfferId);
        if (typeof offerId !== "string") return this.report(command, offerId);
        const refusal = await this.confirmOffer(sale, offerId);
        if (refusal) return this.report(command, refusal);
        await this.announce(sale, offerId);
    }

    private async verifySale(sale: Sale): Promise<Sale | Refusal> {
        if (!sale.isTradeUrlOfBuyer()) return this.refusal(SaleOfferNotSentReason.TRADE_URL_NOT_BUYERS);
        if (sale.isTooLateToSend(this.ports.clock.now())) return this.refusal(SaleOfferNotSentReason.DEADLINE_PASSED);
        const trade = await this.ports.trades.findSaleTrade(sale.getDepositId());
        if (trade?.phase !== SaleTradePhase.AWAITING_OFFER || trade.expiresAt === undefined)
            return this.refusal(SaleOfferNotSentReason.TRADE_NOT_WAITING);
        if (!sale.isConfirmedBy(trade)) return this.refusal(SaleOfferNotSentReason.TRADE_MISMATCH);
        const bounded = sale.withDeadline(trade.expiresAt).withListing(trade.listedAt);
        if (bounded.isTooLateToSend(this.ports.clock.now()))
            return this.refusal(SaleOfferNotSentReason.DEADLINE_PASSED);
        return bounded;
    }

    private refusal(reason: SaleOfferNotSentReason, details: string[] = []): Refusal {
        return { reason, details };
    }

    private async resumeOrSend(sale: Sale, replacesOfferId?: string): Promise<string | Refusal> {
        const sentBefore = this.sentOfferIds.get(sale.getDepositId());
        if (sentBefore !== undefined && sentBefore !== replacesOfferId) return sentBefore;
        const prior = PriorSaleOffers.of(
            sale,
            await this.listPriorOffers(sale),
            this.ports.clock.now(),
            replacesOfferId,
        );
        const block = prior.getBlock();
        if (block !== undefined) return this.refusal(BLOCK_REASONS[block]);
        return prior.getResumable()?.getId() ?? this.sendNewOffer(sale);
    }

    private async listPriorOffers(sale: Sale): Promise<SentOffer[]> {
        const sinceMs = this.ports.clock.now() - SENT_OFFERS_LOOKBACK_MS;
        const offers = await this.ports.offers.listSentSince(sale.getAccountId(), sinceMs);
        return offers.map((offer) => SentOffer.create(offer));
    }

    private async sendNewOffer(sale: Sale): Promise<string | Refusal> {
        const item = sale.getItem();
        if (!(await this.ports.inventory.holdsTradable(sale.getAccountId(), item)))
            return this.refusal(SaleOfferNotSentReason.ASSET_NOT_TRADABLE);
        const offerId = await this.ports.offers.send(sale.getAccountId(), {
            tradeUrl: sale.getTradeUrl(),
            partnerSteamId: sale.getBuyerSteamId(),
            item,
        });
        this.sentOfferIds.set(sale.getDepositId(), offerId);
        return offerId;
    }

    private async confirmOffer(sale: Sale, offerId: string): Promise<Refusal | undefined> {
        const offer = SentOffer.create(await this.ports.offers.getSent(sale.getAccountId(), offerId));
        const verdict = SaleOfferVerificationPolicy.forOffer(sale, offerId).verify(offer);
        const offerDetail = `offer ${offerId}`;
        if (!verdict.isAccepted())
            return this.refusal(SaleOfferNotSentReason.SENT_OFFER_REJECTED, [offerDetail, ...verdict.getReasons()]);
        if (sale.isTooLateToSend(this.ports.clock.now()))
            return this.refusal(SaleOfferNotSentReason.DEADLINE_PASSED, [offerDetail]);
        if (offer.needsConfirmation()) await this.ports.offers.confirm(sale.getAccountId(), offerId);
        return undefined;
    }

    private async announce(sale: Sale, tradeOfferId: string): Promise<void> {
        const identity = { accountId: sale.getAccountId(), depositId: sale.getDepositId(), tradeOfferId };
        await this.eventBus.publish([new SaleOfferSentEvent(identity)]);
        this.logger.info(SALE_LOG_EVENTS.OFFER_SENT, { ...identity, buyerSteamId: sale.getBuyerSteamId() });
    }

    private async report(command: SendSaleOfferCommand, refusal: Refusal): Promise<void> {
        const { accountId, depositId } = command;
        const fields = { accountId, depositId, reason: refusal.reason, details: [...refusal.details] };
        if (QUIET_REASONS.includes(refusal.reason)) this.logger.info(SALE_LOG_EVENTS.OFFER_NOT_SENT, fields);
        else this.logger.error(SALE_LOG_EVENTS.OFFER_NOT_SENT, { ...fields, alert: SALE_ALERT });
        try {
            await this.eventBus.publish([new SaleOfferNotSentEvent({ accountId, depositId, ...refusal })]);
        } catch (error) {
            this.logger.error(SALE_LOG_EVENTS.NOT_SENT_UNREPORTED, { depositId, alert: SALE_ALERT }, error);
        }
    }

    private messageOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    private refusalFor(error: unknown): Refusal {
        const reason =
            error instanceof DomainError ? SaleOfferNotSentReason.INVALID_SALE : SaleOfferNotSentReason.STEP_FAILED;
        return this.refusal(reason, [this.messageOf(error)]);
    }
}
