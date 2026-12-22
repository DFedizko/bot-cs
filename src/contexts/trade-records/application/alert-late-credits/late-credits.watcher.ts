import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import { ExpectedCredit } from "../../domain/trade-record/expected-credit";
import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { AwaitedCredit, AwaitedCreditsDao } from "./awaited-credits.dao";

type Run = { accountId: number; historyRead: boolean };

export class LateCreditsWatcher {
    static readonly ALERT_AGAIN_AFTER_MS = 86_400_000;
    private readonly lastAlerts = new Map<number, number>();

    constructor(
        private readonly credits: AwaitedCreditsDao,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    async check(accountId: number, historyRead: boolean): Promise<void> {
        const awaited = await this.credits.findAwaited(accountId);
        const now = this.clock.now();
        awaited
            .filter((credit) => ExpectedCredit.of(credit).isLateAt(now) && this.mayAlert(credit, now))
            .forEach((credit) => this.alert({ accountId, historyRead }, credit, now));
    }

    private mayAlert({ depositId }: AwaitedCredit, now: number): boolean {
        const lastAlert = this.lastAlerts.get(depositId);
        return lastAlert === undefined || now - lastAlert >= LateCreditsWatcher.ALERT_AGAIN_AFTER_MS;
    }

    private alert(run: Run, credit: AwaitedCredit, now: number): void {
        const { tradeRecordId, depositId, marketHashName, soldAt, reversalWindowEndsAt } = credit;
        this.lastAlerts.set(depositId, now);
        this.logger.error(TRADE_RECORD_LOG_EVENTS.CREDIT_LATE, {
            ...run,
            tradeRecordId,
            depositId,
            marketHashName,
            soldAt: new Date(soldAt).toISOString(),
            reversalWindowEndsAt: reversalWindowEndsAt === null ? null : new Date(reversalWindowEndsAt).toISOString(),
            lateByMs: ExpectedCredit.of(credit).lateByAt(now),
            alert: TRADE_RECORD_ALERT,
        });
    }
}
