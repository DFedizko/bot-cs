export type StoredPayload = Record<string, unknown>;

export type UpcastableEvent = {
    eventType: string;
    schemaVersion: number;
    payload: StoredPayload;
};

export interface EventUpcaster {
    readonly eventType: string;
    readonly fromVersion: number;
    upcast(payload: StoredPayload): StoredPayload;
}
