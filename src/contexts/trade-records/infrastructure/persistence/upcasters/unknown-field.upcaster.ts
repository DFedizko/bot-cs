import type { EventUpcaster, StoredPayload } from "@/packages/infrastructure/event-sourcing/event-upcaster";

export class UnknownFieldUpcaster implements EventUpcaster {
    private static readonly UNKNOWN = null;
    readonly fromVersion = 1;

    constructor(
        readonly eventType: string,
        private readonly field: string,
    ) {}

    upcast(payload: StoredPayload): StoredPayload {
        return { ...payload, [this.field]: UnknownFieldUpcaster.UNKNOWN };
    }
}
