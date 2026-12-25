import type { Lot } from "@/contexts/trading/shared/external/csgoempire/market/csg-auctions.fake";
import { CASE_NAME, MARKET_NAME, SELLER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";

const AUCTION_MS = 180_000;
const FIRST_LOT_ID = 51_000_001;
export const LOT_ID = FIRST_LOT_ID;
export const LOT_PRICE = 1_000;

export const skinLot = (overrides: Partial<Lot> = {}): Lot => ({
    depositId: LOT_ID,
    marketName: MARKET_NAME,
    assetId: "32000000001",
    commodity: false,
    priceCents: LOT_PRICE,
    suggestedCents: LOT_PRICE,
    sellerSteamId: SELLER_STEAM_ID,
    endsAt: Date.now() + AUCTION_MS,
    ...overrides,
});

export const caseLot = (overrides: Partial<Lot> = {}): Lot =>
    skinLot({ marketName: CASE_NAME, commodity: true, ...overrides });
