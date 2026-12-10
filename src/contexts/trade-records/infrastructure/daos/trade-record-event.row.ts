export type TradeRecordEventRow = {
    streamId: string;
    streamVersion: number;
    eventType: string;
    schemaVersion: number;
    payload: Record<string, unknown>;
    factKey: string;
    occurredAt: number;
    recordedAt: number;
};
