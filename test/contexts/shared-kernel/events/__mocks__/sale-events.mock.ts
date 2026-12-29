import type { ItemSoldPayload } from "@/contexts/shared-kernel/events/item-sold.event";
import type { SaleOfferIdentity } from "@/contexts/shared-kernel/events/sale-offer-identity";
import type { SaleOfferAcceptedPayload } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";

export const itemSoldPayload = (): ItemSoldPayload => ({
    accountId: 1234567,
    depositId: 987654,
    assetId: "90000000105",
    appId: 730,
    marketHashName: "AK-47 | Redline (Field-Tested)",
    buyerSteamId: "76561201960265730",
    tradeUrl: "https://steamcommunity.com/tradeoffer/new/?partner=4000000002&token=abcd1234",
    deadline: "2026-11-26T12:30:00.000Z",
    recommendedCents: 1180,
    reportedAt: null,
});

export const saleOfferIdentity = (): SaleOfferIdentity => ({
    accountId: 1234567,
    depositId: 987654,
    tradeOfferId: "7012345678",
});

export const STEAM_REPORTED_AT = Date.parse("2026-11-26T12:10:00.000Z");

export const saleOfferAccepted = (): SaleOfferAcceptedPayload => ({
    ...saleOfferIdentity(),
    reportedAt: STEAM_REPORTED_AT,
});
