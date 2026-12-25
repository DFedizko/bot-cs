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
        return (
            this.isHeldByOther(offer) ||
            this.isExactFor(
                this.others.filter((other) => other.isOpen()),
                offer,
            )
        );
    }

    choose(free: readonly ReceivedOffer[], passing: readonly ReceivedOffer[]): ReceivedOffer | undefined {
        const exact = free.filter((offer) => this.isExact(offer));
        if (exact.length > 0) return exact.length === SINGLE_MATCH ? exact[0] : undefined;
        return free.length <= this.countRivals(passing) + 1 ? this.findOldest(free) : undefined;
    }

    findArrived(accepted: readonly ReceivedOffer[]): ReceivedOffer | undefined {
        const owners = this.others.filter((other) => other.mayOwnArrivedItem());
        const unclaimed = accepted.filter((offer) => !this.isHeldByOther(offer) && !this.isExactFor(owners, offer));
        const exact = unclaimed.find((offer) => this.isExact(offer));
        return exact ?? unclaimed.at(this.countCompleted(accepted));
    }

    private isHeldByOther(offer: ReceivedOffer): boolean {
        return this.others.some((other) => other.holdsOffer(offer.getId()));
    }

    private isExact(offer: ReceivedOffer): boolean {
        return offer.carriesAssetOf(this.delivery.getExpectedItem());
    }

    private isExactFor(owners: readonly Delivery[], offer: ReceivedOffer): boolean {
        return !this.isExact(offer) && owners.some((owner) => offer.carriesAssetOf(owner.getExpectedItem()));
    }

    private countRivals(passing: readonly ReceivedOffer[]): number {
        const rivals = this.others.filter((other) => other.isOpen() && !other.isAcceptingOffer());
        return this.countWithoutExact(rivals, passing);
    }

    private countCompleted(accepted: readonly ReceivedOffer[]): number {
        const completed = this.others.filter((other) => other.wasCompletedWithoutUs());
        return this.countWithoutExact(completed, accepted);
    }

    private countWithoutExact(purchases: readonly Delivery[], offers: readonly ReceivedOffer[]): number {
        return purchases
            .filter((purchase) => purchase.isSamePurchaseAs(this.delivery))
            .filter((purchase) => !offers.some((offer) => offer.carriesAssetOf(purchase.getExpectedItem()))).length;
    }

    private findOldest(offers: readonly ReceivedOffer[]): ReceivedOffer | undefined {
        return offers.toSorted((first, second) => first.compareAge(second))[0];
    }
}
