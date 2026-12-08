import type { WatchedSaleOffer } from "@/contexts/delivery/application/sale-offer-watch";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";

export const SALE_OFFER_ID = "7555000888";
export const REPLACING_OFFER_ID = "8000000001";
export const OTHER_DEPOSIT_ID = 41250999;

export const watchedSaleOffer = (overrides: Partial<WatchedSaleOffer> = {}): WatchedSaleOffer => ({
    accountId: ACCOUNT_ID,
    depositId: DEPOSIT_ID,
    tradeOfferId: SALE_OFFER_ID,
    ...overrides,
});
