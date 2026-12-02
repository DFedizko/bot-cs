export enum SaleOfferNotSentReason {
    INVALID_SALE = "invalid_sale",
    TRADE_URL_NOT_BUYERS = "trade_url_not_buyers",
    DEADLINE_PASSED = "deadline_passed",
    TRADE_NOT_WAITING = "trade_not_waiting",
    TRADE_MISMATCH = "trade_mismatch",
    SUSPICIOUS_OFFER = "suspicious_offer",
    ALREADY_DELIVERED = "already_delivered",
    PREVIOUS_OFFER_CLOSED = "previous_offer_closed",
    SEVERAL_OPEN_OFFERS = "several_open_offers",
    ASSET_NOT_TRADABLE = "asset_not_tradable",
    SENT_OFFER_REJECTED = "sent_offer_rejected",
    STEP_FAILED = "step_failed",
}
