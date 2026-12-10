export type TradeRecordFailedEventRow = {
    id: number;
    eventName: string;
    payload: string;
    error: string;
    attempts: number;
    firstFailedAt: number;
    lastFailedAt: number;
    resolvedAt: number | null;
};
