import type { Logger } from "@/packages/application/logger";
import { DEPOSIT_LOG_EVENTS } from "../../application/deposit.log-events";
import type { DepositStatusJournal, DepositStatusSource } from "../../application/deposit-status.journal";
import type { DepositStatusChange } from "../../application/track-deposit-update/deposit-status-change";

type ObservedStatus = { status: number; reportedAt?: number };

export class DepositStatusJournalLoggingAdapter implements DepositStatusJournal {
    private readonly latest = new Map<number, ObservedStatus>();

    constructor(private readonly logger: Logger) {}

    observe(change: DepositStatusChange, source: DepositStatusSource): void {
        const { depositId, status, reportedAt } = change;
        const previous = this.latest.get(depositId);
        if (status === undefined || this.isOutdated(reportedAt, previous)) return;
        this.latest.set(depositId, { status, reportedAt: reportedAt ?? previous?.reportedAt });
        if (status !== previous?.status) this.log(change, source, previous?.status);
    }

    private isOutdated(reportedAt: number | undefined, previous: ObservedStatus | undefined): boolean {
        if (reportedAt === undefined || previous?.reportedAt === undefined) return false;
        return reportedAt < previous.reportedAt;
    }

    private log(change: DepositStatusChange, source: DepositStatusSource, previousStatus?: number): void {
        const { accountId, depositId, raw } = change;
        this.logger.info(DEPOSIT_LOG_EVENTS.STATUS_CHANGED, {
            accountId,
            depositId,
            marketHashName: change.marketName ?? null,
            status: change.status,
            statusMessage: change.statusMessage ?? null,
            previousStatus: previousStatus ?? null,
            reversalWindowEndsAt: this.isoOf(change.reversalWindowEndsAt),
            reportedAt: this.isoOf(change.reportedAt),
            source,
        });
        this.logger.debug(DEPOSIT_LOG_EVENTS.RAW_STATUS, { depositId, source, raw });
    }

    private isoOf(time: number | undefined): string | null {
        return time !== undefined && Number.isFinite(time) ? new Date(time).toISOString() : null;
    }
}
