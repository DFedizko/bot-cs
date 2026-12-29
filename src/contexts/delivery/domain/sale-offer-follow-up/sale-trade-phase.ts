export enum SaleTradePhase {
    AWAITING_OFFER = "awaiting_offer",
    IN_PROGRESS = "in_progress",
    COMPLETED = "completed",
    CANCELLED = "cancelled",
    TIMED_OUT = "timed_out",
}

export const UNSOLD_TRADE_PHASES: readonly SaleTradePhase[] = [SaleTradePhase.CANCELLED, SaleTradePhase.TIMED_OUT];

export const ENDED_TRADE_PHASES: readonly SaleTradePhase[] = [SaleTradePhase.COMPLETED, ...UNSOLD_TRADE_PHASES];
