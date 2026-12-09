import type { EventListener } from "@/packages/application/event-listener";
import type { Command } from "@/packages/building-blocks/command";
import type { Event } from "@/packages/building-blocks/event";
import type { FactQueue } from "./fact-queue";

export abstract class RecordFactListener<TEvent extends Event<unknown>> implements EventListener<TEvent> {
    constructor(private readonly queue: FactQueue) {}

    abstract subscribedTo(): string;

    on(event: TEvent): Promise<void> {
        const at = this.reportedAtOf(event) ?? event.ocurredAt.getTime();
        this.queue.enqueue({ eventName: event.name, command: this.toCommand(event, at) });
        return Promise.resolve();
    }

    protected abstract toCommand(event: TEvent, at: number): Command;

    private reportedAtOf(event: TEvent): number | null {
        const { reportedAt } = (event.payload ?? {}) as { reportedAt?: number | null };
        return reportedAt ?? null;
    }
}
