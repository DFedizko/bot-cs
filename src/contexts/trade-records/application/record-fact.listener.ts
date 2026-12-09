import type { EventListener } from "@/packages/application/event-listener";
import type { Command } from "@/packages/building-blocks/command";
import type { Event } from "@/packages/building-blocks/event";
import type { FactQueue } from "./fact-queue";

export abstract class RecordFactListener<TEvent extends Event<unknown>> implements EventListener<TEvent> {
    constructor(private readonly queue: FactQueue) {}

    abstract subscribedTo(): string;

    on(event: TEvent): Promise<void> {
        this.queue.enqueue({ eventName: event.name, command: this.toCommand(event, event.ocurredAt.getTime()) });
        return Promise.resolve();
    }

    protected abstract toCommand(event: TEvent, at: number): Command;
}
