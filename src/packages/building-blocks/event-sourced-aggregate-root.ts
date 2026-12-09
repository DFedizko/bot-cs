import { AggregateRoot, type AggregateId } from "./aggregate-root";
import type { DomainEvent } from "./domain-event";

export abstract class EventSourcedAggregateRoot<
    TId extends AggregateId,
    TEvent extends DomainEvent<unknown>,
> extends AggregateRoot<TId> {
    private version = 0;

    getVersion(): number {
        return this.version;
    }

    override pullDomainEvents(): TEvent[] {
        const events = super.pullDomainEvents() as TEvent[];
        this.version += events.length;
        return events;
    }

    protected rehydrate(history: readonly TEvent[]): void {
        history.forEach((event) => this.applyPast(event));
    }

    protected recordThat(event: TEvent): void {
        this.apply(event);
        this.record(event);
    }

    protected abstract apply(event: TEvent): void;

    private applyPast(event: TEvent): void {
        this.apply(event);
        this.version += 1;
    }
}
