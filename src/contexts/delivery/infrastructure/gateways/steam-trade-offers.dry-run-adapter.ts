import { DELIVERY_LOG_EVENTS } from "../../application/delivery.log-events";
import type { Logger } from "@/packages/application/logger";
import type {
    ReceivedOffersGateway,
    TradeOfferDTO,
} from "../../application/accept-delivery-offer/received-offers.gateway";
import {
    ACCEPT_OUTCOME,
    type AcceptOutcome,
    type OfferAcceptanceGateway,
} from "../../application/accept-delivery-offer/offer-acceptance.gateway";
import type { OfferConfirmationGateway } from "../../application/confirm-trade-offer/offer-confirmation.gateway";
import type { OfferCancellationGateway } from "../../application/cancel-trade-offer/offer-cancellation.gateway";

const DRY_RUN_OUTCOME: AcceptOutcome = ACCEPT_OUTCOME.ACCEPTED;
const ACCEPT = "accept_offer";
const CANCEL = "cancel_offer";
const CONFIRM = "confirm_offer";

export class SteamTradeOffersDryRunAdapter
    implements ReceivedOffersGateway, OfferAcceptanceGateway, OfferConfirmationGateway, OfferCancellationGateway
{
    constructor(
        private readonly gateway: ReceivedOffersGateway,
        private readonly logger: Logger,
    ) {}

    listReceivedActive(accountId: number, tradeId: number): Promise<TradeOfferDTO[]> {
        return this.gateway.listReceivedActive(accountId, tradeId);
    }

    listAcceptedSince(accountId: number, sinceMs: number): Promise<TradeOfferDTO[]> {
        return this.gateway.listAcceptedSince(accountId, sinceMs);
    }

    async findOutcome(): Promise<AcceptOutcome | undefined> {
        return undefined;
    }

    async accept(accountId: number, offerId: string): Promise<AcceptOutcome> {
        this.logWouldDo(ACCEPT, accountId, offerId);
        return DRY_RUN_OUTCOME;
    }

    async cancel(accountId: number, offerId: string): Promise<void> {
        this.logWouldDo(CANCEL, accountId, offerId);
    }

    async confirm(accountId: number, offerId: string): Promise<void> {
        this.logWouldDo(CONFIRM, accountId, offerId);
    }

    private logWouldDo(action: string, accountId: number, offerId: string): void {
        this.logger.info(DELIVERY_LOG_EVENTS.DRY_RUN, { action, accountId, tradeOfferId: offerId });
    }
}
