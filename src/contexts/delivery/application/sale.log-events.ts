export const SALE_LOG_EVENTS = {
    OFFER_SENT: "sale.offer_sent",
    SEND_IN_PROGRESS: "sale.send_in_progress",
    OFFER_NOT_SENT: "sale.offer_not_sent",
    NOT_SENT_UNREPORTED: "sale.not_sent_unreported",
    FOLLOWING: "sale.following",
    OFFER_ACCEPTED: "sale.offer_accepted",
    ACCEPTED_AFTER_TRADE_ENDED: "sale.accepted_after_trade_ended",
    OFFER_CANCELLED: "sale.offer_cancelled",
    CANCEL_FAILED: "sale.cancel_failed",
    CANCELLED_BY_UNKNOWN: "sale.cancelled_by_unknown_party",
    OFFER_RESENT: "sale.offer_resent",
    RESEND_REFUSED: "sale.resend_refused",
    DECLINED_NO_RESEND: "sale.declined_no_resend",
    TOO_LATE_TO_RESEND: "sale.too_late_to_resend",
    FOLLOW_STOPPED: "sale.follow_stopped",
    CHECK_FAILED: "sale.check_failed",
    UNKNOWN_OPEN_OFFER: "sale.unknown_open_offer",
    RESUME_FAILED: "sale.resume_failed",
} as const;

export const SALE_ALERT = "sale";
