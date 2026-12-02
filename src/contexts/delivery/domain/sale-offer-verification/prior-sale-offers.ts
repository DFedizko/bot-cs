import type { Sale } from "../sale-offer/sale";
import { PriorOfferBlock } from "./prior-offer-block";
import { SaleOfferRejectionReason } from "./sale-offer-rejection-reason";
import { SaleOfferVerificationPolicy } from "./sale-offer-verification-policy";
import type { SentOffer } from "./sent-offer";
import { SentOfferStatus } from "./sent-offer-status";

const SINGLE_OFFER = 1;

export class PriorSaleOffers {
    private constructor(
        private readonly offers: readonly SentOffer[],
        private readonly policy: SaleOfferVerificationPolicy,
    ) {}

    static of(sale: Sale, offers: readonly SentOffer[]): PriorSaleOffers {
        return new PriorSaleOffers(
            offers.filter((offer) => offer.givesItemOf(sale)),
            SaleOfferVerificationPolicy.forSale(sale),
        );
    }

    isClear(): boolean {
        return this.offers.length === 0;
    }

    getResumable(): SentOffer | undefined {
        if (this.getBlock() !== undefined || this.offers.length !== SINGLE_OFFER) return undefined;
        return this.offers[0];
    }

    getBlock(): PriorOfferBlock | undefined {
        if (this.offers.some((offer) => this.isSuspicious(offer))) return PriorOfferBlock.SUSPICIOUS_OFFER;
        if (this.hasStatus(SentOfferStatus.ACCEPTED)) return PriorOfferBlock.ALREADY_DELIVERED;
        if (this.hasStatus(SentOfferStatus.CLOSED)) return PriorOfferBlock.PREVIOUS_OFFER_CLOSED;
        if (this.offers.length > SINGLE_OFFER) return PriorOfferBlock.SEVERAL_OPEN_OFFERS;
        return undefined;
    }

    private isSuspicious(offer: SentOffer): boolean {
        return this.policy
            .verify(offer)
            .getReasons()
            .some((reason) => reason !== SaleOfferRejectionReason.NOT_OPEN);
    }

    private hasStatus(status: SentOfferStatus): boolean {
        return this.offers.some((offer) => offer.getStatus() === status);
    }
}
