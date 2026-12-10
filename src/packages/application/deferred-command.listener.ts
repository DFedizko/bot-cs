import type { Command } from "../building-blocks/command";
import type { Event } from "../building-blocks/event";
import type { DeferredCommandQueue } from "./deferred-command-queue";
import type { EventListener } from "./event-listener";

export abstract class DeferredCommandListener<TEvent extends Event<unknown>> implements EventListener<TEvent> {
    protected static readonly WHEN_PUBLISHED = null;

    constructor(private readonly queue: DeferredCommandQueue) {}

    abstract subscribedTo(): string;

    on(event: TEvent): Promise<void> {
        const happenedAt = this.happenedAtOf(event) ?? event.ocurredAt.getTime();
        this.queue.enqueue({ eventName: event.name, command: this.toCommand(event, happenedAt) });
        return Promise.resolve();
    }

    protected abstract toCommand(event: TEvent, happenedAt: number): Command;

    protected abstract happenedAtOf(event: TEvent): number | null;
}
