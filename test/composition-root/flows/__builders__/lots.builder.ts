import type { Lot } from "@/contexts/trading/shared/external/csgoempire/market/csg-auctions.fake";
import { lot, LOT_ID } from "@/contexts/trading/shared/external/csgoempire/market/__builders__/market.builder";
import { CASE_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";

export { LOT_ID };
export const LOT_PRICE = lot().priceCents;

export const skinLot = lot;

export const caseLot = (overrides: Partial<Lot> = {}): Lot =>
    lot({ marketName: CASE_NAME, commodity: true, ...overrides });
