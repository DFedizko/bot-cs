export type StoredPayload = Record<string, unknown>;

export interface EventUpcaster {
    readonly eventType: string;
    readonly fromVersion: number;
    upcast(payload: StoredPayload): StoredPayload;
}
