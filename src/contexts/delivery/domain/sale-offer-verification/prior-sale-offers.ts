import type { Sale } from "../sale-offer/sale";
import { PriorOfferBlock } from "./prior-offer-block";
import { SaleOfferRejectionReason } from "./sale-offer-rejection-reason";
import { SaleOfferVerificationPolicy } from "./sale-offer-verification-policy";
import type { SentOffer } from "./sent-offer";
import { SentOfferStatus } from "./sent-offer-status";

const SINGLE_OFFER = 1;
const CLOSED_STATUSES: readonly SentOfferStatus[] = [SentOfferStatus.CANCELLED, SentOfferStatus.CLOSED];

export class PriorSaleOffers {
    static readonly MAX_RESENDS = 2;

    private constructor(
        private readonly offers: readonly SentOffer[],
        private readonly policy: SaleOfferVerificationPolicy,
        private readonly replacedOfferId?: string,
    ) {}

    static of(sale: Sale, offers: readonly SentOffer[], nowMs: number, replacedOfferId?: string): PriorSaleOffers {
        return new PriorSaleOffers(
            offers.filter((offer) => offer.givesItemOf(sale) && !offer.isFromEarlierSale(sale.getListedAt(), nowMs)),
            SaleOfferVerificationPolicy.forSale(sale),
            replacedOfferId,
        );
    }

    isClear(): boolean {
        return this.offers.length === 0;
    }

    getResumable(): SentOffer | undefined {
        const open = this.openOffers();
        if (this.getBlock() !== undefined || open.length !== SINGLE_OFFER) return undefined;
        return open[0];
    }

    getBlock(): PriorOfferBlock | undefined {
        if (this.offers.some((offer) => this.isSuspicious(offer))) return PriorOfferBlock.SUSPICIOUS_OFFER;
        if (this.hasStatus(SentOfferStatus.ACCEPTED)) return PriorOfferBlock.ALREADY_DELIVERED;
        if (this.offers.some((offer) => CLOSED_STATUSES.includes(offer.getStatus())))
            return PriorOfferBlock.PREVIOUS_OFFER_CLOSED;
        const open = this.openOffers().length;
        if (open > SINGLE_OFFER) return PriorOfferBlock.SEVERAL_OPEN_OFFERS;
        if (open === SINGLE_OFFER) return undefined;
        return this.declineBlock();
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

    private openOffers(): SentOffer[] {
        return this.offers.filter((offer) => offer.isOpen());
    }

    private declineBlock(): PriorOfferBlock | undefined {
        const declined = this.offers.filter((offer) => offer.getStatus() === SentOfferStatus.DECLINED);
        if (declined.length > PriorSaleOffers.MAX_RESENDS) return PriorOfferBlock.RESEND_LIMIT_REACHED;
        if (this.replacedOfferId === undefined)
            return declined.length > 0 ? PriorOfferBlock.PREVIOUS_OFFER_DECLINED : undefined;
        if (!declined.some((offer) => offer.getId() === this.replacedOfferId))
            return PriorOfferBlock.REPLACED_OFFER_NOT_DECLINED;
        return undefined;
    }
}
