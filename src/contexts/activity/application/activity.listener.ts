import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import type { Logger } from "@/packages/application/logger";
import type { Event } from "@/packages/building-blocks/event";
import type { ActivityCommand } from "./activity.command";
import { ACTIVITY_LOG_EVENTS } from "./activity.log-events";

export abstract class ActivityListener<TEvent extends Event<unknown>> implements EventListener<TEvent> {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly logger: Logger,
    ) {}

    abstract subscribedTo(): string;

    async on(event: TEvent): Promise<void> {
        try {
            const command = this.toCommand(event);
            if (command) await this.commandBus.dispatch(command);
        } catch (error: unknown) {
            this.logger.warn(ACTIVITY_LOG_EVENTS.EVENT_NOT_SHOWN, { eventName: event.name }, error);
        }
    }

    protected abstract toCommand(event: TEvent): ActivityCommand | null;

    protected happenedAt({ ocurredAt }: TEvent, reportedAt: number | null): number {
        return reportedAt ?? ocurredAt.getTime();
    }
}
