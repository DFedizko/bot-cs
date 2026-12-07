import type { SaleOfferIdentity } from "@/contexts/shared-kernel/events/sale-offer-identity";

export type WatchedSaleOffer = SaleOfferIdentity;

export interface SaleOfferWatch {
    watch(offer: WatchedSaleOffer): boolean;
    unwatch(offer: WatchedSaleOffer): boolean;
    find(depositId: number): WatchedSaleOffer | undefined;
}
