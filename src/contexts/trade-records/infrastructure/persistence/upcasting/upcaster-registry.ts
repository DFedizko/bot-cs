import type { TradeRecordEventRow } from "../../daos/trade-record-event.row";
import type { EventUpcaster } from "./event-upcaster";

export class UpcasterRegistry {
    static readonly FIRST_VERSION = 1;
    private static readonly NEXT = 1;

    constructor(private readonly upcasters: readonly EventUpcaster[]) {}

    upcast(row: TradeRecordEventRow): TradeRecordEventRow {
        const upcaster = this.upcasterFor(row.eventType, row.schemaVersion);
        if (!upcaster) return row;
        return this.upcast({
            ...row,
            schemaVersion: row.schemaVersion + UpcasterRegistry.NEXT,
            payload: upcaster.upcast(row.payload),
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
