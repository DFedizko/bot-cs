import { DELIVERY_LOG_EVENTS } from "../../application/delivery.log-events";
import type { Logger } from "@/packages/application/logger";
import type { OfferToSendDTO, SaleOffersGateway, SentOfferDTO } from "../../application/sale-offers.gateway";
import type { SaleInventoryGateway } from "../../application/send-sale-offer/sale-inventory.gateway";
import type { SaleItem } from "../../domain/sale-offer/sale-item";
import { SentOfferStatus } from "../../domain/sale-offer-verification/sent-offer-status";

type SaleSteamGateways = SaleOffersGateway & SaleInventoryGateway;

const DRY_RUN_OFFER_PREFIX = "dry-run-";
const SEND = "send_sale_offer";
const CONFIRM = "confirm_sale_offer";
const CANCEL = "cancel_sale_offer";

export class SteamSaleOffersDryRunAdapter implements SaleOffersGateway, SaleInventoryGateway {
    private static readonly NEVER_ON_STEAM = null;
    private readonly wouldBeOffers = new Map<string, SentOfferDTO>();

    constructor(
        private readonly gateway: SaleSteamGateways,
        private readonly logger: Logger,
    ) {}

    async listSentSince(accountId: number, sinceMs: number): Promise<SentOfferDTO[]> {
        const sent = await this.gateway.listSentSince(accountId, sinceMs);
        return [...sent, ...this.wouldBeOffers.values()];
    }

    getSent(accountId: number, offerId: string): Promise<SentOfferDTO> {
        const wouldBe = this.wouldBeOffers.get(offerId);
        return wouldBe ? Promise.resolve(structuredClone(wouldBe)) : this.gateway.getSent(accountId, offerId);
    }

    async send(accountId: number, offer: OfferToSendDTO): Promise<string> {
        const id = `${DRY_RUN_OFFER_PREFIX}${offer.item.assetId}`;
        this.wouldBeOffers.set(id, this.wouldBeOffer(id, offer));
        this.logger.info(DELIVERY_LOG_EVENTS.DRY_RUN, {
            action: SEND,
            accountId,
            assetId: offer.item.assetId,
            partnerSteamId: offer.partnerSteamId,
        });
        return id;
    }

    async confirm(accountId: number, offerId: string): Promise<void> {
        const wouldBe = this.wouldBeOffers.get(offerId);
        if (wouldBe) this.wouldBeOffers.set(offerId, { ...wouldBe, status: SentOfferStatus.ACTIVE });
        this.logger.info(DELIVERY_LOG_EVENTS.DRY_RUN, { action: CONFIRM, accountId, tradeOfferId: offerId });
    }

    async cancel(accountId: number, offerId: string): Promise<void> {
        const wouldBe = this.wouldBeOffers.get(offerId);
        if (wouldBe) this.wouldBeOffers.set(offerId, { ...wouldBe, status: SentOfferStatus.CANCELLED });
        this.logger.info(DELIVERY_LOG_EVENTS.DRY_RUN, { action: CANCEL, accountId, tradeOfferId: offerId });
    }

    holdsTradable(accountId: number, item: SaleItem): Promise<boolean> {
        return this.gateway.holdsTradable(accountId, item);
    }

    private wouldBeOffer(id: string, offer: OfferToSendDTO): SentOfferDTO {
        return {
            id,
            partnerSteamId: offer.partnerSteamId,
            status: SentOfferStatus.NEEDS_CONFIRMATION,
            itemsToGive: [{ ...offer.item }],
            itemsToReceive: [],
            createdAt: SteamSaleOffersDryRunAdapter.NEVER_ON_STEAM,
            updatedAt: SteamSaleOffersDryRunAdapter.NEVER_ON_STEAM,
        };
    }
}
