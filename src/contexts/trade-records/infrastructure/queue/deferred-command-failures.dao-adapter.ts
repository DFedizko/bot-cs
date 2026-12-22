import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../../application/trade-record.log-events";
import type { Logger } from "@/packages/application/logger";
import type { DeferredCommandFailure, DeferredCommandFailures } from "@/packages/application/deferred-command-failures";
import type { TradeRecordFailedEventsDao } from "../daos/trade-record-failed-events.dao";

export class DeferredCommandFailuresDaoAdapter implements DeferredCommandFailures {
    constructor(
        private readonly failedEvents: TradeRecordFailedEventsDao.Record,
        private readonly logger: Logger,
    ) {}

    async handOver(failure: DeferredCommandFailure): Promise<void> {
        const { eventName } = failure.deferred;
        try {
            await this.keep(failure);
        } catch (error: unknown) {
            this.logger.error(TRADE_RECORD_LOG_EVENTS.FACT_LOST, { eventName, alert: TRADE_RECORD_ALERT }, error);
            throw error;
        }
        this.logger.error(TRADE_RECORD_LOG_EVENTS.FACT_FAILED, {
            eventName,
            attempts: failure.attempts,
            reason: failure.reason,
            command: failure.deferred.command,
            alert: TRADE_RECORD_ALERT,
        });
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
}
