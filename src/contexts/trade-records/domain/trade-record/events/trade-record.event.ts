import { DomainEvent } from "@/packages/building-blocks/domain-event";
import type { CreateEventProps } from "@/packages/building-blocks/event";
import type { TradeRecordId } from "../trade-record-id";

export type FactPayload = { factKey: string };

export abstract class TradeRecordEvent<TPayload extends FactPayload = FactPayload> extends DomainEvent<TPayload> {
    constructor(name: string, id: TradeRecordId, payload: TPayload, occurredAt: number) {
        super({
            aggregateId: id,
            name,
            payload,
            ocurredAt: new Date(occurredAt),
        } as unknown as CreateEventProps<TPayload> & {
            aggregateId: TradeRecordId;
        });
    }

    getFactKey(): string {
        return (this.payload as TPayload).factKey;
    }

    getOccurredAt(): number {
        return this.ocurredAt.getTime();
    }
}
