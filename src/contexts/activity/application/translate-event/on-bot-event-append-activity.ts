import type { EventListener } from "@/packages/application/event-listener";
import type { Logger } from "@/packages/application/logger";
import type { Event } from "@/packages/building-blocks/event";
import type { ActivityFact } from "../activity-entry";
import type { ActivityLog } from "../activity-log";
import { ACTIVITY_LOG_EVENTS } from "../activity.log-events";

export type TranslateEvent<TEvent> = (event: TEvent) => ActivityFact | null;

export class OnBotEventAppendActivity<TEvent extends Event<unknown>> implements EventListener<TEvent> {
    constructor(
        private readonly eventName: string,
        private readonly translate: TranslateEvent<TEvent>,
        private readonly log: ActivityLog,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return this.eventName;
    }

    async on(event: TEvent): Promise<void> {
        try {
            const fact = this.translate(event);
            if (fact) this.log.append(fact);
        } catch (error: unknown) {
            this.logger.warn(ACTIVITY_LOG_EVENTS.EVENT_NOT_SHOWN, { eventName: this.eventName }, error);
        }
    }
}
