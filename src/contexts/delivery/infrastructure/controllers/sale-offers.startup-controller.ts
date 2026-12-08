import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import type { SaleTradeDTO, SaleTradesGateway } from "../../application/sale-trades.gateway";
import { SENT_OFFERS_LOOKBACK_MS, type SaleOffersGateway } from "../../application/sale-offers.gateway";
import type { SaleClock } from "../../application/sale-clock";
import { SendSaleOfferCommand } from "../../application/send-sale-offer/send-sale-offer.command";
import { FollowSaleOfferCommand } from "../../application/follow-sale-offer/follow-sale-offer.command";
import { CheckSaleOfferCommand } from "../../application/check-sale-offer/check-sale-offer.command";
import { SALE_ALERT } from "../../application/send-sale-offer/send-sale-offer.command-handler";
import { SentOffer } from "../../domain/sale-offer-verification/sent-offer";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import type { ScheduledTask, Scheduler } from "../tracking/scheduler";

export type SaleStartupPorts = {
    trades: SaleTradesGateway;
    offers: SaleOffersGateway;
    clock: SaleClock;
    scheduler: Scheduler;
};

export class SaleOffersStartupController {
    static readonly RETRY_MS = 60_000;
    private readonly retries = new Map<number, ScheduledTask>();
    private readonly resuming = new Set<number>();

    constructor(
        private readonly ports: SaleStartupPorts,
        private readonly commandBus: CommandBus,
        private readonly logger: Logger,
    ) {}

    async resume(accountId: number): Promise<void> {
        if (this.resuming.has(accountId)) return;
        this.resuming.add(accountId);
        try {
            await this.rebuild(accountId);
            this.stopRetrying(accountId);
        } catch (error) {
            this.alertAndRetry(accountId, error);
        } finally {
            this.resuming.delete(accountId);
        }
    }

    private async rebuild(accountId: number): Promise<void> {
        const trades = await this.ports.trades.listSaleTrades();
        const offers = await this.listSentOffers(accountId);
        await trades.reduce(
            (previous, trade) => previous.then(() => this.resumeSale(accountId, trade, offers)),
            Promise.resolve(),
        );
        this.alertOrphans(offers, trades);
    }

    private async listSentOffers(accountId: number): Promise<SentOffer[]> {
        const sinceMs = this.ports.clock.now() - SENT_OFFERS_LOOKBACK_MS;
        const offers = await this.ports.offers.listSentSince(accountId, sinceMs);
        return offers.map((offer) => SentOffer.create(offer));
    }

    private async resumeSale(accountId: number, trade: SaleTradeDTO, offers: SentOffer[]): Promise<void> {
        if (trade.phase === SaleTradePhase.AWAITING_OFFER) await this.resumeSending(accountId, trade);
        const offer = this.offerToFollow(offers.filter((candidate) => candidate.givesAsset(trade.assetId)));
        if (!offer) return;
        const identity = { accountId, depositId: trade.depositId, tradeOfferId: offer.getId() };
        await this.commandBus.dispatch(new FollowSaleOfferCommand(identity));
        await this.commandBus.dispatch(new CheckSaleOfferCommand(identity));
    }

    private resumeSending(accountId: number, trade: SaleTradeDTO): Promise<void> {
        if (trade.expiresAt === undefined) return Promise.resolve();
        return this.commandBus.dispatch(
            new SendSaleOfferCommand({
                accountId,
                depositId: trade.depositId,
                assetId: trade.assetId,
                appId: CS_APP_ID,
                marketHashName: trade.marketHashName,
                buyerSteamId: trade.buyerSteamId,
                tradeUrl: trade.tradeUrl,
                deadline: trade.expiresAt,
            }),
        );
    }

    private offerToFollow(offers: SentOffer[]): SentOffer | undefined {
        return offers.find((offer) => offer.isOpen()) ?? offers.reduce<SentOffer | undefined>(this.later, undefined);
    }

    private later(latest: SentOffer | undefined, offer: SentOffer): SentOffer {
        return latest && BigInt(latest.getId()) > BigInt(offer.getId()) ? latest : offer;
    }

    private alertOrphans(offers: SentOffer[], trades: SaleTradeDTO[]): void {
        offers
            .filter((offer) => offer.isOpen() && !trades.some((trade) => offer.givesAsset(trade.assetId)))
            .forEach((offer) =>
                this.logger.error(
                    `${SALE_ALERT} Open offer "${offer.getId()}" gives an item of no trade CSGOEmpire lists; not touching it, check it by hand`,
                ),
            );
    }

    private stopRetrying(accountId: number): void {
        this.retries.get(accountId)?.cancel();
        this.retries.delete(accountId);
    }

    private alertAndRetry(accountId: number, error: unknown): void {
        const reason = error instanceof Error ? error.message : String(error);
        const message = `Could not resume the sale offers of account "${accountId}": ${reason}`;
        if (this.retries.has(accountId)) return this.logger.log(message);
        this.logger.error(`${SALE_ALERT} ${message}`);
        const retry = this.ports.scheduler.every(SaleOffersStartupController.RETRY_MS, () => this.resume(accountId));
        this.retries.set(accountId, retry);
    }
}
