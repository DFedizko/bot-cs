import { SaleOfferRejectionReason } from "../sale-offer-rejection-reason";
import { SaleOfferRule } from "../sale-offer-rule";
import type { SentOffer } from "../sent-offer";

export class GoesToBuyer extends SaleOfferRule {
    readonly reason = SaleOfferRejectionReason.UNEXPECTED_PARTNER;

    constructor(private readonly buyerSteamId: string) {
        super();
    }

    isSatisfiedBy(offer: SentOffer): boolean {
        return offer.getPartnerSteamId() === this.buyerSteamId;
    }
}
