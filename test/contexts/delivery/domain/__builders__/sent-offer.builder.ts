import { SentOffer, type SentOfferProps } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import type { SaleItem } from "@/contexts/delivery/domain/sale-offer/sale-item";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import { ASSET_ID } from "./delivery.builder";
import { BUYER_STEAM_ID } from "./sale.builder";

export const SENT_OFFER_ID = "7012345678";
export const OTHER_SENT_OFFER_ID = "7012345999";
export const UNRELATED_ASSET_ID = "11122233344";

export const soldItem = (overrides: Partial<SaleItem> = {}): SaleItem => ({
    assetId: ASSET_ID,
    appId: CS_APP_ID,
    contextId: "2",
    ...overrides,
});

export const sentOfferProps = (overrides: Partial<SentOfferProps> = {}): SentOfferProps => ({
    id: SENT_OFFER_ID,
    partnerSteamId: BUYER_STEAM_ID,
    status: SentOfferStatus.NEEDS_CONFIRMATION,
    itemsToGive: [soldItem()],
    itemsToReceive: [],
    createdAt: null,
    updatedAt: null,
    ...overrides,
});

export const sentOffer = (overrides: Partial<SentOfferProps> = {}): SentOffer =>
    SentOffer.create(sentOfferProps(overrides));
