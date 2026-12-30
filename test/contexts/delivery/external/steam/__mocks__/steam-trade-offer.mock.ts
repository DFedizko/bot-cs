import type { SteamEconItem, SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { SteamOfferToSend } from "@/contexts/delivery/infrastructure/steam/steam-offer-sender";
import { BUYER_STEAM_ID, BUYER_TRADE_URL } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import {
    ASSET_ID,
    CASE_NAME,
    MARKET_NAME,
    SELLER_STEAM_ID,
} from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { OFFER_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";

export const OUR_ASSET_ID = "90000000110";
export const OTHER_OFFER_ID = "9000000022";
export const STEAM_OFFER_CREATED_AT = Date.parse("2026-10-23T10:20:00.000Z");
export const STEAM_OFFER_UPDATED_AT = Date.parse("2026-10-23T10:24:09.000Z");

export const steamEconItem = (overrides: Partial<SteamEconItem> = {}): SteamEconItem => ({
    assetid: ASSET_ID,
    appid: 730,
    contextid: "2",
    classid: "900000032",
    instanceid: "900000031",
    amount: 1,
    name: "AK-47 | Redline",
    market_hash_name: MARKET_NAME,
    commodity: false,
    ...overrides,
});

export const steamCaseItem = (overrides: Partial<SteamEconItem> = {}): SteamEconItem =>
    steamEconItem({ name: CASE_NAME, market_hash_name: CASE_NAME, commodity: true, ...overrides });

export const steamTradeOffer = (overrides: Partial<SteamTradeOffer> = {}): SteamTradeOffer => ({
    id: OFFER_ID,
    partner: SELLER_STEAM_ID,
    state: STEAM_OFFER_STATE.ACTIVE,
    message: "",
    itemsToGive: [],
    itemsToReceive: [steamEconItem()],
    isOurOffer: false,
    isGlitched: false,
    escrowEndsAt: null,
    createdAt: STEAM_OFFER_CREATED_AT,
    updatedAt: STEAM_OFFER_UPDATED_AT,
    ...overrides,
});

export const scamOfferAskingOurItems = (): SteamTradeOffer =>
    steamTradeOffer({ id: OTHER_OFFER_ID, itemsToGive: [steamEconItem({ assetid: OUR_ASSET_ID })] });

export const offerToSend = (overrides: Partial<SteamOfferToSend> = {}): SteamOfferToSend => ({
    tradeUrl: BUYER_TRADE_URL,
    partnerSteamId: BUYER_STEAM_ID,
    item: { assetid: steamEconItem().assetid, appid: 730, contextid: "2" },
    ...overrides,
});
