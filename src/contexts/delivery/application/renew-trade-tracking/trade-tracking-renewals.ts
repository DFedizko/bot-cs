export interface TradeTrackingRenewals {
    renewAt(accountId: number, atMs: number): void;
    retryLater(accountId: number): number;
}
