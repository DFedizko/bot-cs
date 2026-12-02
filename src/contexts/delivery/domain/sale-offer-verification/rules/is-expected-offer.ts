import { SaleOfferRejectionReason } from "../sale-offer-rejection-reason";
import { SaleOfferRule } from "../sale-offer-rule";
import type { SentOffer } from "../sent-offer";

export class IsExpectedOffer extends SaleOfferRule {
    readonly reason = SaleOfferRejectionReason.WRONG_OFFER;

    constructor(private readonly offerId: string) {
        super();
    }

    isSatisfiedBy(offer: SentOffer): boolean {
        return offer.getId() === this.offerId;
    }
}
