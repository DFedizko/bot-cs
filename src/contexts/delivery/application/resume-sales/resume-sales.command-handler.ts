import { SALE_ALERT, SALE_LOG_EVENTS } from "../sale.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import type { SaleTradeDTO, SaleTradesGateway } from "../sale-trades.gateway";
import { SENT_OFFERS_LOOKBACK_MS, type SaleOffersGateway } from "../sale-offers.gateway";
import type { SaleClock } from "../sale-clock";
import { SendSaleOfferCommand } from "../send-sale-offer/send-sale-offer.command";
import { FollowSaleOfferCommand } from "../follow-sale-offer/follow-sale-offer.command";
import { CheckSaleOfferCommand } from "../check-sale-offer/check-sale-offer.command";
import { ListedSales } from "../../domain/sale-offer-verification/listed-sales";
import { SentOffer } from "../../domain/sale-offer-verification/sent-offer";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import { ResumeSalesCommand } from "./resume-sales.command";

export type ResumeSalesPorts = {
    trades: SaleTradesGateway;
    offers: SaleOffersGateway;
    clock: SaleClock;
};

const UNKNOWN_LISTING = 0;
const SINGLE_TRADE = 1;

export class ResumeSalesCommandHandler implements CommandHandler<ResumeSalesCommand> {
    constructor(
        private readonly ports: ResumeSalesPorts,
        private readonly resolveBus: () => CommandBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return ResumeSalesCommand.COMMAND_NAME;
    }

    async handle({ accountId }: ResumeSalesCommand): Promise<void> {
        const trades = (await this.ports.trades.listSaleTrades()).toSorted(this.byListing);
        const offers = await this.listSentOffers(accountId);
        await trades.reduce(
            (previous, trade) => previous.then(() => this.resumeSale(accountId, trade, trades, offers)),
            Promise.resolve(),
        );
        this.alertOrphans(offers, trades);
    }

    private byListing(first: SaleTradeDTO, second: SaleTradeDTO): number {
        return (first.listedAt ?? UNKNOWN_LISTING) - (second.listedAt ?? UNKNOWN_LISTING);
    }

    private async listSentOffers(accountId: number): Promise<SentOffer[]> {
        const sinceMs = this.ports.clock.now() - SENT_OFFERS_LOOKBACK_MS;
        const offers = await this.ports.offers.listSentSince(accountId, sinceMs);
        return offers.map((offer) => SentOffer.create(offer));
    }

    private async resumeSale(
        accountId: number,
        trade: SaleTradeDTO,
        trades: SaleTradeDTO[],
        offers: SentOffer[],
    ): Promise<void> {
        if (trade.phase === SaleTradePhase.AWAITING_OFFER) await this.resumeSending(accountId, trade);
        const listedTwice = trades.filter(({ assetId }) => assetId === trade.assetId).length > SINGLE_TRADE;
        const sent = listedTwice ? await this.listSentOffers(accountId) : offers;
        const offer = new ListedSales(trades).offerToFollow(trade, sent, this.ports.clock.now());
        if (!offer) return;
        const identity = { accountId, depositId: trade.depositId, tradeOfferId: offer.getId() };
        await this.resolveBus().dispatch(new FollowSaleOfferCommand(identity, trade));
        await this.resolveBus().dispatch(new CheckSaleOfferCommand(identity));
    }

    private async resumeSending(accountId: number, trade: SaleTradeDTO): Promise<void> {
        if (trade.expiresAt === undefined) return;
        await this.resolveBus().dispatch(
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

    private alertOrphans(offers: SentOffer[], trades: SaleTradeDTO[]): void {
        offers
            .filter((offer) => offer.isOpen() && !trades.some((trade) => offer.givesAsset(trade.assetId)))
            .forEach((offer) =>
                this.logger.error(SALE_LOG_EVENTS.UNKNOWN_OPEN_OFFER, {
                    tradeOfferId: offer.getId(),
                    alert: SALE_ALERT,
                }),
            );
    }
}
