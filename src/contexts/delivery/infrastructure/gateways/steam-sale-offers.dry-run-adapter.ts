import type { Logger } from "@/packages/application/logger";
import type { OfferToSendDTO, SaleOffersGateway, SentOfferDTO } from "../../application/sale-offers.gateway";
import type { SaleInventoryGateway } from "../../application/send-sale-offer/sale-inventory.gateway";
import type { SaleItem } from "../../domain/sale-offer/sale-item";
import { SentOfferStatus } from "../../domain/sale-offer-verification/sent-offer-status";

type SaleSteamGateways = SaleOffersGateway & SaleInventoryGateway;

const DRY_RUN_OFFER_PREFIX = "dry-run-";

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
        this.logger.log(
            `[dry-run] Would send account "${accountId}"'s asset "${offer.item.assetId}" to "${offer.partnerSteamId}"`,
        );
        return id;
    }

    async confirm(accountId: number, offerId: string): Promise<void> {
        const wouldBe = this.wouldBeOffers.get(offerId);
        if (wouldBe) this.wouldBeOffers.set(offerId, { ...wouldBe, status: SentOfferStatus.ACTIVE });
        this.logger.log(`[dry-run] Would confirm sale offer "${offerId}" for account "${accountId}"`);
    }

    async cancel(accountId: number, offerId: string): Promise<void> {
        const wouldBe = this.wouldBeOffers.get(offerId);
        if (wouldBe) this.wouldBeOffers.set(offerId, { ...wouldBe, status: SentOfferStatus.CANCELLED });
        this.logger.log(`[dry-run] Would cancel sale offer "${offerId}" for account "${accountId}"`);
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
            updatedAt: SteamSaleOffersDryRunAdapter.NEVER_ON_STEAM,
        };
    }
}
