import type { SaleOfferRejectionReason } from "./sale-offer-rejection-reason";

export class SaleOfferVerdict {
    constructor(
        private readonly offerId: string,
        private readonly reasons: readonly SaleOfferRejectionReason[],
    ) {}

    getOfferId(): string {
        return this.offerId;
    }

    getReasons(): readonly SaleOfferRejectionReason[] {
        return this.reasons;
    }

    isAccepted(): boolean {
        return this.reasons.length === 0;
    }
}
