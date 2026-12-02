import { ApplicationEvent } from "@/packages/building-blocks/application-event";
import type { SaleOfferNotSentReason } from "./sale-offer-not-sent-reason";

export type SaleOfferNotSentPayload = {
    accountId: number;
    depositId: number;
    reason: SaleOfferNotSentReason;
    details: string[];
};

export class SaleOfferNotSentEvent extends ApplicationEvent<SaleOfferNotSentPayload> {
    static readonly EVENT_NAME = "sale_offer_not_sent";

    constructor(payload: SaleOfferNotSentPayload) {
        super({ name: SaleOfferNotSentEvent.EVENT_NAME, payload });
    }
}
