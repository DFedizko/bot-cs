import type { Delivery } from "../delivery/delivery";
import type { ReceivedOffer } from "./received-offer";

const SINGLE_MATCH = 1;

export class OfferMatcher {
    private constructor(
        private readonly delivery: Delivery,
        private readonly others: readonly Delivery[],
    ) {}

    static forDelivery(delivery: Delivery, purchases: readonly Delivery[]): OfferMatcher {
        return new OfferMatcher(
            delivery,
            purchases.filter((purchase) => purchase.getTradeId() !== delivery.getTradeId()),
        );
    }

    isReserved(offer: ReceivedOffer): boolean {
        if (this.others.some((other) => other.getAcceptedOfferId() === offer.getId())) return true;
        if (offer.carriesAssetOf(this.delivery.getExpectedItem())) return false;
        return this.others.some((other) => other.canTakeOffers() && offer.carriesAssetOf(other.getExpectedItem()));
    }

    choose(offers: readonly ReceivedOffer[]): ReceivedOffer | undefined {
        const exact = offers.filter((offer) => offer.carriesAssetOf(this.delivery.getExpectedItem()));
        if (exact.length > 0) return exact.length === SINGLE_MATCH ? exact[0] : undefined;
        return offers.length <= this.countSamePurchases() ? this.findOldest(offers) : undefined;
    }

    private countSamePurchases(): number {
        const same = this.others.filter((other) => other.canTakeOffers() && other.isSamePurchaseAs(this.delivery));
        return same.length + 1;
    }

    private findOldest(offers: readonly ReceivedOffer[]): ReceivedOffer | undefined {
        return offers.toSorted((first, second) => first.compareAge(second))[0];
    }
}
