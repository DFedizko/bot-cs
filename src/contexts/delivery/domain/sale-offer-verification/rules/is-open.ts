import { SaleOfferRejectionReason } from "../sale-offer-rejection-reason";
import { SaleOfferRule } from "../sale-offer-rule";
import type { SentOffer } from "../sent-offer";

export class IsOpen extends SaleOfferRule {
    readonly reason = SaleOfferRejectionReason.NOT_OPEN;

    isSatisfiedBy(offer: SentOffer): boolean {
        return offer.isOpen();
    }
}
