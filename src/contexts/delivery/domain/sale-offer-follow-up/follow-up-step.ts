export enum FollowUpStep {
    ANNOUNCE_ACCEPTED = "announce_accepted",
    CANCEL_OFFER = "cancel_offer",
    FINISH_CANCEL = "finish_cancel",
    RESEND = "resend",
    RESUME_SEND = "resume_send",
    ALERT_UNKNOWN_CANCEL = "alert_unknown_cancel",
    ALERT_DECLINED_OFFER = "alert_declined_offer",
    TOO_LATE_TO_RESEND = "too_late_to_resend",
    STOP = "stop",
    WAIT = "wait",
}
