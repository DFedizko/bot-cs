import { OfferRejectionReason } from "../offer-rejection-reason";
import { OfferRule } from "../offer-rule";
import type { ReceivedOffer } from "../received-offer";

export class HasNoTradeHold extends OfferRule {
    readonly reason = OfferRejectionReason.TRADE_HOLD;

    isSatisfiedBy(offer: ReceivedOffer): boolean {
        return !offer.isOnHold();
    }
}
