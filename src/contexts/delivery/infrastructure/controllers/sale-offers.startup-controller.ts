import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import type { SaleTradeDTO, SaleTradesGateway } from "../../application/sale-trades.gateway";
import { SENT_OFFERS_LOOKBACK_MS, type SaleOffersGateway } from "../../application/sale-offers.gateway";
import type { SaleClock } from "../../application/sale-clock";
import { SendSaleOfferCommand } from "../../application/send-sale-offer/send-sale-offer.command";
import { FollowSaleOfferCommand } from "../../application/follow-sale-offer/follow-sale-offer.command";
import { CheckSaleOfferCommand } from "../../application/check-sale-offer/check-sale-offer.command";
import { SentOffer } from "../../domain/sale-offer-verification/sent-offer";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";

export type SaleStartupPorts = { trades: SaleTradesGateway; offers: SaleOffersGateway; clock: SaleClock };

export class SaleOffersStartupController {
    constructor(
        private readonly ports: SaleStartupPorts,
        private readonly commandBus: CommandBus,
        private readonly logger: Logger,
    ) {}

    async resume(accountId: number): Promise<void> {
        try {
            const trades = await this.ports.trades.listSaleTrades();
            if (trades.length === 0) return;
            const offers = await this.listSentOffers(accountId);
            await trades.reduce(
                (previous, trade) => previous.then(() => this.resumeSale(accountId, trade, offers)),
                Promise.resolve(),
            );
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            this.logger.log(`Could not resume the sale offers of account "${accountId}": ${reason}`);
        }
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
}
