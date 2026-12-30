import type { Logger } from "@/packages/application/logger";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { EvaluationTally, EvaluationVerdict } from "../../application/evaluate-item/evaluation-tally";
import { BIDDING_LOG_EVENTS } from "../../application/bidding.log-events";

type FailureCount = { reason: string; count: number };

const FAILURE_VALUE = /\(.*$/;
const TOP_FAILURES = 5;
const EVALUATED_VERDICTS: readonly EvaluationVerdict[] = ["approved", "rejected", "skipped"];

export class EvaluationTallyLoggingAdapter implements EvaluationTally {
    static readonly PERIOD_MS = 60_000;
    private verdicts = new Map<EvaluationVerdict, number>();
    private failures = new Map<string, number>();

    constructor(
        private readonly logger: Logger,
        private readonly timer: Timer,
    ) {}

    start(): void {
        this.timer.defer(() => this.summarize(), EvaluationTallyLoggingAdapter.PERIOD_MS);
    }

    record(verdict: EvaluationVerdict, failures: readonly string[] = []): void {
        this.verdicts.set(verdict, this.countOf(verdict) + 1);
        failures.forEach((failure) => this.countFailure(failure));
    }

    private countOf(verdict: EvaluationVerdict): number {
        return this.verdicts.get(verdict) ?? 0;
    }

    private countFailure(failure: string): void {
        const reason = failure.replace(FAILURE_VALUE, "");
        this.failures.set(reason, (this.failures.get(reason) ?? 0) + 1);
    }

    private summarize(): void {
        this.logger.info(BIDDING_LOG_EVENTS.ITEMS_EVALUATED, {
            periodMs: EvaluationTallyLoggingAdapter.PERIOD_MS,
            evaluated: EVALUATED_VERDICTS.reduce((total, verdict) => total + this.countOf(verdict), 0),
            approved: this.countOf("approved"),
            rejected: this.countOf("rejected"),
            skipped: this.countOf("skipped"),
            unwanted: this.countOf("unwanted"),
            paused: this.countOf("paused"),
            topFailures: this.rankFailures(),
        });
        this.verdicts = new Map();
        this.failures = new Map();
        this.start();
    }

    private rankFailures(): FailureCount[] {
        return [...this.failures]
            .map(([reason, count]) => ({ reason, count }))
            .sort((first, second) => second.count - first.count)
            .slice(0, TOP_FAILURES);
    }
}
