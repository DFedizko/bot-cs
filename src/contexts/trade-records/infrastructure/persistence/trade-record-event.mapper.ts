import { TradeRecordId } from "../../domain/trade-record/trade-record-id";
import type { TradeRecordEvent } from "../../domain/trade-record/events/trade-record.event";
import { UnknownTradeRecordEventError } from "../../domain/trade-record/errors/unknown-trade-record-event.error";
import type { TradeRecordEventRow } from "../daos/trade-record-event.row";
import type { UpcasterRegistry } from "@/packages/infrastructure/event-sourcing/upcaster-registry";
import { TRADE_RECORD_EVENT_CLASSES } from "./trade-record-event-classes";

export class TradeRecordEventMapper {
    constructor(private readonly upcasters: UpcasterRegistry) {}

    toRow(event: TradeRecordEvent, streamVersion: number, recordedAt: number): TradeRecordEventRow {
        return {
            streamId: event.aggregateId.getValue() as string,
            streamVersion,
            eventType: event.name,
            schemaVersion: this.upcasters.currentVersionOf(event.name),
            payload: { ...event.payload },
            factKey: event.getFactKey(),
            occurredAt: event.getOccurredAt(),
            recordedAt,
        };
    }

    toEvent(stored: TradeRecordEventRow): TradeRecordEvent {
        const row = this.upcasters.upcast(stored);
        const eventClass = TRADE_RECORD_EVENT_CLASSES.get(row.eventType);
        if (!eventClass) throw new UnknownTradeRecordEventError(row.eventType);
        return new eventClass(TradeRecordId.restore(row.streamId), row.payload as never, row.occurredAt);
    }
}
