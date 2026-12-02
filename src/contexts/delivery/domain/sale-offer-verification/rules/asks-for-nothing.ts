import { SaleOfferRejectionReason } from "../sale-offer-rejection-reason";
import { SaleOfferRule } from "../sale-offer-rule";
import type { SentOffer } from "../sent-offer";

export class AsksForNothing extends SaleOfferRule {
    readonly reason = SaleOfferRejectionReason.ASKS_FOR_ITEMS;

    isSatisfiedBy(offer: SentOffer): boolean {
        return offer.getItemsToReceive().length === 0;
    }
}
