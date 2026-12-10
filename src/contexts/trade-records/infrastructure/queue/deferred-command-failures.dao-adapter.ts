import type { Logger } from "@/packages/application/logger";
import type { DeferredCommandFailure, DeferredCommandFailures } from "@/packages/application/deferred-command-failures";
import type { TradeRecordFailedEventsDao } from "../daos/trade-record-failed-events.dao";

export class DeferredCommandFailuresDaoAdapter implements DeferredCommandFailures {
    static readonly ALERT = "[trade-record-alert]";

    constructor(
        private readonly failedEvents: TradeRecordFailedEventsDao.Record,
        private readonly logger: Logger,
    ) {}

    async handOver({ deferred, reason, attempts, firstFailedAt, lastFailedAt }: DeferredCommandFailure): Promise<void> {
        const { eventName, command } = deferred;
        this.logger.error(
            `${DeferredCommandFailuresDaoAdapter.ALERT} Could not record "${eventName}" after ${attempts} attempts: ${reason}`,
        );
        await this.failedEvents.record({
            eventName,
            payload: JSON.stringify(command),
            error: reason,
            attempts,
            firstFailedAt,
            lastFailedAt,
        });
    }
}
