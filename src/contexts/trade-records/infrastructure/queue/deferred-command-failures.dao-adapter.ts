import type { Logger } from "@/packages/application/logger";
import type { DeferredCommandFailure, DeferredCommandFailures } from "@/packages/application/deferred-command-failures";
import type { TradeRecordFailedEventsDao } from "../daos/trade-record-failed-events.dao";

export class DeferredCommandFailuresDaoAdapter implements DeferredCommandFailures {
    static readonly ALERT = "[trade-record-alert]";

    constructor(
        private readonly failedEvents: TradeRecordFailedEventsDao.Record,
        private readonly logger: Logger,
    ) {}

    async handOver(failure: DeferredCommandFailure): Promise<void> {
        const { eventName } = failure.deferred;
        try {
            await this.keep(failure);
        } catch (error: unknown) {
            this.logger.error(
                `${DeferredCommandFailuresDaoAdapter.ALERT} Lost "${eventName}": ${this.reasonOf(error)}`,
            );
            throw error;
        }
        this.logger.error(
            `${DeferredCommandFailuresDaoAdapter.ALERT} Could not record "${eventName}" after ${failure.attempts} attempts: ${failure.reason}`,
        );
    }

    private keep({ deferred, reason, attempts, firstFailedAt, lastFailedAt }: DeferredCommandFailure): Promise<void> {
        return this.failedEvents.record({
            eventName: deferred.eventName,
            payload: JSON.stringify(deferred.command),
            error: reason,
            attempts,
            firstFailedAt,
            lastFailedAt,
        });
    }

    private reasonOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
}
