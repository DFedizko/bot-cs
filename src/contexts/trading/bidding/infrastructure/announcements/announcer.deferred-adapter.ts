import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { Event } from "@/packages/building-blocks/event";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { Announcer } from "../../application/announcer";
import { BIDDING_LOG_EVENTS } from "../../application/bidding.log-events";

export class AnnouncerDeferredAdapter implements Announcer {
    private static readonly WHEN_THE_BOT_IS_FREE = 0;
    private static readonly MAX_WAITING = 1_000;
    private waiting: Event<unknown>[] = [];
    private dropped = 0;

    constructor(
        private readonly integrationBus: EventBus,
        private readonly timer: Timer,
        private readonly logger: Logger,
    ) {}

    announce(event: Event<unknown>): void {
        if (this.waiting.length < AnnouncerDeferredAdapter.MAX_WAITING) this.waiting.push(event);
        else this.dropped += 1;
        if (this.waiting.length > 1) return;
        this.timer.defer(() => this.publishWaiting(), AnnouncerDeferredAdapter.WHEN_THE_BOT_IS_FREE);
    }

    private publishWaiting(): void {
        const events = this.waiting;
        this.waiting = [];
        this.reportDropped();
        events.forEach((event) => void this.publish(event));
    }

    private reportDropped(): void {
        if (this.dropped === 0) return;
        this.logger.warn(BIDDING_LOG_EVENTS.ANNOUNCEMENTS_DROPPED, { count: this.dropped });
        this.dropped = 0;
    }

    private async publish(event: Event<unknown>): Promise<void> {
        try {
            await this.integrationBus.publish([event]);
        } catch (error: unknown) {
            this.logger.error(BIDDING_LOG_EVENTS.ANNOUNCEMENT_FAILED, { eventName: event.name }, error);
        }
    }
}
