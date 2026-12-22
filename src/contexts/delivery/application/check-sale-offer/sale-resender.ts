import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import type { SaleTradeDTO } from "../sale-trades.gateway";
import type { SaleClock } from "../sale-clock";
import type { SaleOfferWatch, WatchedSaleOffer } from "../sale-offer-watch";
import { SendSaleOfferCommand } from "../send-sale-offer/send-sale-offer.command";
import { SALE_ALERT, SALE_LOG_EVENTS } from "../sale.log-events";
import type { SaleCheck } from "./sale-check";

type Decline = { seenAt: number; attempts: number };

const FIRST_ATTEMPT = 0;

export class SaleResender {
    static readonly ATTEMPT_DELAYS_MS: readonly number[] = [15_000, 60_000, 180_000];
    private readonly declines = new Map<string, Decline>();

    constructor(
        private readonly resolveBus: () => CommandBus,
        private readonly watch: SaleOfferWatch,
        private readonly clock: SaleClock,
        private readonly logger: Logger,
    ) {}

    async resend({ watched, offer, trade }: SaleCheck): Promise<void> {
        if (!trade || trade.buyerSteamId !== offer.getPartnerSteamId())
            return this.giveUp(watched, "CSGOEmpire names another buyer than the one who declined");
        const decline = this.declineOf(watched.tradeOfferId);
        const delay = SaleResender.ATTEMPT_DELAYS_MS[decline.attempts];
        if (delay === undefined) return this.giveUp(watched, `${decline.attempts} re-sends did not go out`);
        if (this.clock.now() < decline.seenAt + delay) return;
        decline.attempts += 1;
        this.logger.info(SALE_LOG_EVENTS.OFFER_RESENT, {
            depositId: watched.depositId,
            tradeOfferId: watched.tradeOfferId,
            attempt: decline.attempts,
        });
        await this.dispatchSend(watched, trade, watched.tradeOfferId);
    }

    async resume({ watched, trade }: SaleCheck): Promise<void> {
        if (trade) await this.dispatchSend(watched, trade);
    }

    private giveUp(watched: WatchedSaleOffer, reason: string): void {
        this.watch.unwatch(watched);
        this.logger.error(SALE_LOG_EVENTS.RESEND_REFUSED, {
            depositId: watched.depositId,
            tradeOfferId: watched.tradeOfferId,
            reason,
            alert: SALE_ALERT,
        });
    }

    private declineOf(offerId: string): Decline {
        const decline = this.declines.get(offerId) ?? { seenAt: this.clock.now(), attempts: FIRST_ATTEMPT };
        this.declines.set(offerId, decline);
        return decline;
    }

    private async dispatchSend(watched: WatchedSaleOffer, trade: SaleTradeDTO, replacesOfferId?: string) {
        if (trade.expiresAt === undefined) return;
        await this.resolveBus().dispatch(
            new SendSaleOfferCommand({
                accountId: watched.accountId,
                depositId: watched.depositId,
                assetId: trade.assetId,
                appId: CS_APP_ID,
                marketHashName: trade.marketHashName,
                buyerSteamId: trade.buyerSteamId,
                tradeUrl: trade.tradeUrl,
                deadline: trade.expiresAt,
                replacesOfferId,
            }),
        );
    }
}
