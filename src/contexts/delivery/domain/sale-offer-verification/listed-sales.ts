import { ValueObject } from "@/packages/building-blocks/value-object";
import type { SentOffer } from "./sent-offer";

export type ListedSale = { assetId: string; listedAt?: number };

export class ListedSales extends ValueObject<readonly ListedSale[]> {
    offerToFollow(sale: ListedSale, offers: readonly SentOffer[], nowMs: number): SentOffer | undefined {
        const own = this.offersOf(sale, offers, nowMs);
        return own.find((offer) => offer.isOpen()) ?? own.reduce<SentOffer | undefined>(this.later, undefined);
    }

    private offersOf(sale: ListedSale, offers: readonly SentOffer[], nowMs: number): SentOffer[] {
        const relistings = this.value.filter((other) => this.isListedAgain(sale, other));
        return offers
            .filter((offer) => offer.givesAsset(sale.assetId) && !offer.isFromEarlierSale(sale.listedAt, nowMs))
            .filter((offer) => relistings.every(({ listedAt }) => offer.wasCreatedBefore(listedAt, nowMs)));
    }

    private isListedAgain(sale: ListedSale, other: ListedSale): boolean {
        if (!sale.listedAt || !other.listedAt) return false;
        return other.assetId === sale.assetId && other.listedAt > sale.listedAt;
    }

    private later(latest: SentOffer | undefined, offer: SentOffer): SentOffer {
        return latest && BigInt(latest.getId()) > BigInt(offer.getId()) ? latest : offer;
    }
}
