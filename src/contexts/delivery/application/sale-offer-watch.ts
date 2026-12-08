import type { SaleOfferIdentity } from "@/contexts/shared-kernel/events/sale-offer-identity";
import type { SaleTradePhase } from "../domain/sale-offer-follow-up/sale-trade-phase";

export type WatchedSaleOffer = SaleOfferIdentity;

export interface SaleOfferWatch {
    watch(offer: WatchedSaleOffer): boolean;
    unwatch(offer: WatchedSaleOffer): boolean;
    find(depositId: number): WatchedSaleOffer | undefined;
    reportPhase(depositId: number, phase: SaleTradePhase): void;
    reportedPhaseOf(depositId: number): SaleTradePhase | undefined;
}
