import type { Logger } from "@/packages/application/logger";
import type { DeliveryJournal, JournalVerdict } from "../../application/delivery-journal";
import { DELIVERY_LOG_EVENTS } from "../../application/delivery.log-events";
import type { Clock } from "../tracking/clock";

type DeliveryRecord = {
    startedAt: number;
    checks: number;
    offersSeen: Set<string>;
    rejectionReasons: Record<string, number>;
    failedChecks: number;
    rateLimits: number;
    acceptedOfferId?: string;
    acceptedAt?: number;
};

const NONE = 0;
const ONE = 1;

export class DeliveryJournalLoggingAdapter implements DeliveryJournal {
    private readonly records = new Map<number, DeliveryRecord>();

    constructor(
        private readonly logger: Logger,
        private readonly clock: Clock,
    ) {}

    started(tradeId: number): void {
        this.records.set(tradeId, this.newRecord());
    }

    checked(tradeId: number, verdicts: readonly JournalVerdict[]): void {
        const record = this.recordOf(tradeId);
        record.checks += ONE;
        verdicts.forEach((verdict) => this.noteVerdict(record, verdict));
    }

    accepted(tradeId: number, offerId: string): void {
        const record = this.recordOf(tradeId);
        record.acceptedOfferId = offerId;
        record.acceptedAt = this.clock.now();
    }

    rateLimited(tradeId: number): void {
        this.recordOf(tradeId).rateLimits += ONE;
    }

    checkFailed(tradeId: number): void {
        this.recordOf(tradeId).failedChecks += ONE;
    }

    ended(tradeId: number, accountId: number, outcome: string): void {
        const record = this.recordOf(tradeId);
        this.records.delete(tradeId);
        const fields = { tradeId, accountId, outcome, ...this.summarize(record) };
        if (record.acceptedOfferId === undefined) return this.logger.warn(DELIVERY_LOG_EVENTS.FINISHED, fields);
        this.logger.info(DELIVERY_LOG_EVENTS.FINISHED, fields);
    }

    private newRecord(): DeliveryRecord {
        return {
            startedAt: this.clock.now(),
            checks: NONE,
            offersSeen: new Set(),
            rejectionReasons: {},
            failedChecks: NONE,
            rateLimits: NONE,
        };
    }

    private recordOf(tradeId: number): DeliveryRecord {
        const record = this.records.get(tradeId) ?? this.newRecord();
        this.records.set(tradeId, record);
        return record;
    }

    private noteVerdict(record: DeliveryRecord, verdict: JournalVerdict): void {
        record.offersSeen.add(verdict.offerId);
        verdict.reasons.forEach((reason) => {
            record.rejectionReasons[reason] = (record.rejectionReasons[reason] ?? NONE) + ONE;
        });
    }

    private summarize(record: DeliveryRecord) {
        return {
            checks: record.checks,
            offersSeen: record.offersSeen.size,
            ...(record.acceptedOfferId === undefined ? {} : { acceptedOfferId: record.acceptedOfferId }),
            rejectionReasons: record.rejectionReasons,
            failedChecks: record.failedChecks,
            rateLimits: record.rateLimits,
            ...(record.acceptedAt === undefined ? {} : { timeToAcceptMs: record.acceptedAt - record.startedAt }),
            durationMs: this.clock.now() - record.startedAt,
        };
    }
}
