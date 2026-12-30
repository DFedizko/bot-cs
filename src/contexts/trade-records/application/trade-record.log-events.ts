export const TRADE_RECORD_ALERT = "trade-record";

export const TRADE_RECORD_LOG_EVENTS = {
    FACT_SAVED: "trade_record.fact_saved",
    FACT_FAILED: "trade_record.fact_failed",
    FACT_LOST: "trade_record.fact_lost",
    CREDIT_LATE: "trade_record.credit_late",
    CREDIT_CHECK_FAILED: "trade_record.credit_check_failed",
    UNKNOWN_CREDIT: "trade_record.unknown_credit",
    INVOICE_READ: "trade_record.invoice_read",
    UNKNOWN_INVOICE: "trade_record.unknown_invoice_status",
    INVOICE_MISMATCH: "trade_record.invoice_mismatch",
    RECONCILED: "trade_record.reconciled",
    RECONCILE_FAILED: "trade_record.reconcile_failed",
    ACTIVE_TRADES_FAILED: "trade_record.active_trades_failed",
    UNLOCK_CHECK_FAILED: "trade_record.unlock_check_failed",
    ATTEMPT_RECORDED: "trade_record.purchase_attempt_recorded",
    ORIGIN_DECIDED: "trade_record.origin_decided",
} as const;
