import { Specification } from "@/packages/building-blocks/specification";
import type { SaleOfferRejectionReason } from "./sale-offer-rejection-reason";
import type { SentOffer } from "./sent-offer";

export abstract class SaleOfferRule extends Specification<SentOffer> {
    abstract readonly reason: SaleOfferRejectionReason;
}
