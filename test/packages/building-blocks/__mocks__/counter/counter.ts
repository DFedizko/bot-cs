import { DomainEvent } from "@/packages/building-blocks/domain-event";
import { EventSourcedAggregateRoot } from "@/packages/building-blocks/event-sourced-aggregate-root";
import { UUID } from "@/packages/domain-primitives/uuid";

export class CounterIncrementedEvent extends DomainEvent<{ by: number }> {
    static readonly EVENT_NAME = "counter_incremented";

    constructor(id: UUID, by: number) {
        super({ aggregateId: id, name: CounterIncrementedEvent.EVENT_NAME, payload: { by } });
    }
}

export class Counter extends EventSourcedAggregateRoot<UUID, CounterIncrementedEvent> {
    private total = 0;

    static fromHistory(id: UUID, history: CounterIncrementedEvent[]): Counter {
        const counter = new Counter(id);
        counter.rehydrate(history);
        return counter;
    }

    increment(by: number): void {
        this.recordThat(new CounterIncrementedEvent(this.id, by));
    }

    getTotal(): number {
        return this.total;
    }

    protected apply(event: CounterIncrementedEvent): void {
        this.total += event.payload.by;
    }
}
