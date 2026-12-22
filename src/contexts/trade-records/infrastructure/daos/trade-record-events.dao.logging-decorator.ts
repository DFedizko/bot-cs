import { CAUSED_BY } from "@/packages/application/deferred-command-queue";
import type { LogContext } from "@/packages/application/log-context";
import type { LogFields, Logger } from "@/packages/application/logger";
import { TradesReconciler } from "../../application/reconcile-trades/trades.reconciler";
import { TRADE_RECORD_LOG_EVENTS } from "../../application/trade-record.log-events";
import type { TradeRecordEventRow } from "./trade-record-event.row";
import type { TradeRecordCommit, TradeRecordEventsDao } from "./trade-record-events.dao";
import type { TradeRecordRow } from "./trade-record.row";

const FactSource = { LIVE: "live", RECONCILER: "reconciler", PERSON: "person" } as const;

type FactSource = (typeof FactSource)[keyof typeof FactSource];

export class TradeRecordEventsDaoLoggingDecorator implements TradeRecordEventsDao {
    private static readonly EVENT_PREFIX = "trade_record.";

    constructor(
        private readonly dao: TradeRecordEventsDao,
        private readonly logger: Logger,
        private readonly context: LogContext,
    ) {}

    async append(commit: TradeRecordCommit): Promise<void> {
        await this.dao.append(commit);
        commit.events.forEach((event) => this.logSaved(event, commit.projection));
    }

    readStream(streamId: string): Promise<TradeRecordEventRow[]> {
        return this.dao.readStream(streamId);
    }

    readAll(): Promise<TradeRecordEventRow[]> {
        return this.dao.readAll();
    }

    private logSaved(event: TradeRecordEventRow, record: TradeRecordRow): void {
        this.logger.info(TRADE_RECORD_LOG_EVENTS.FACT_SAVED, {
            accountId: record.accountId,
            tradeRecordId: event.streamId,
            marketHashName: record.marketHashName,
            status: record.status,
            version: event.streamVersion,
            fact: event.eventType.replace(TradeRecordEventsDaoLoggingDecorator.EVENT_PREFIX, ""),
            happenedAt: this.isoOf(event.occurredAt),
            recordedAt: this.isoOf(event.recordedAt),
            source: this.sourceOf(this.context.fields()[CAUSED_BY]),
            ...this.knownOnly({
                purchaseId: record.purchaseId,
                depositId: record.depositId,
                creditedCents: record.creditedCents,
                reversalWindowEndsAt: record.reversalWindowEndsAt && this.isoOf(record.reversalWindowEndsAt),
            }),
        });
    }

    private isoOf(time: number): string {
        return new Date(time).toISOString();
    }

    private sourceOf(cause: unknown): FactSource {
        if (cause === undefined) return FactSource.PERSON;
        return cause === TradesReconciler.FACT_SOURCE ? FactSource.RECONCILER : FactSource.LIVE;
    }

    private knownOnly(fields: LogFields): LogFields {
        return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null));
    }
}
