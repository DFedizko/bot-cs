import type { EventUpcaster, UpcastableEvent } from "./event-upcaster";

export class UpcasterRegistry {
    static readonly FIRST_VERSION = 1;
    private static readonly NEXT = 1;

    constructor(private readonly upcasters: readonly EventUpcaster[]) {}

    upcast<TEvent extends UpcastableEvent>(stored: TEvent): TEvent {
        const upcaster = this.upcasterFor(stored.eventType, stored.schemaVersion);
        if (!upcaster) return stored;
        return this.upcast({
            ...stored,
            schemaVersion: stored.schemaVersion + UpcasterRegistry.NEXT,
            payload: upcaster.upcast(stored.payload),
        });
    }

    currentVersionOf(eventType: string): number {
        const ofType = this.upcasters.filter((upcaster) => upcaster.eventType === eventType);
        return UpcasterRegistry.FIRST_VERSION + ofType.length;
    }

    private upcasterFor(eventType: string, version: number): EventUpcaster | undefined {
        return this.upcasters.find((upcaster) => upcaster.eventType === eventType && upcaster.fromVersion === version);
    }
}
