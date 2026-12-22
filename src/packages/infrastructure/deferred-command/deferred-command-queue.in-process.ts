import type { CommandBus } from "../../application/command-bus";
import type { Clock } from "../../application/clock";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import type { LogFields, Logger } from "../../application/logger";
import type { LogContext } from "../../application/log-context";
import { CAUSED_BY, type DeferredCommand, type DeferredCommandQueue } from "../../application/deferred-command-queue";
import type { DeferredCommandFailures } from "../../application/deferred-command-failures";
import type { RetryPolicy } from "./retry-policy";
import type { Timer } from "./timer";

type Attempt = { deferred: DeferredCommand; number: number; logFields: LogFields; firstFailedAt?: number };
type FailedAttempt = Attempt & { firstFailedAt: number };

export class DeferredCommandQueueInProcess implements DeferredCommandQueue {
    private static readonly NOW = 0;
    private static readonly FIRST = 1;
    private readonly pending: Attempt[] = [];
    private readonly idleWaiters: (() => void)[] = [];
    private draining = false;
    private scheduledRetries = 0;

    constructor(
        private readonly commandBus: CommandBus,
        private readonly failures: DeferredCommandFailures,
        private readonly policy: RetryPolicy,
        private readonly timer: Timer,
        private readonly clock: Clock,
        private readonly logger: Logger,
        private readonly context: LogContext,
    ) {}

    enqueue(deferred: DeferredCommand): void {
        const logFields = { ...this.context.fields(), [CAUSED_BY]: deferred.eventName };
        this.push({ deferred, number: DeferredCommandQueueInProcess.FIRST, logFields });
    }

    whenIdle(): Promise<void> {
        if (this.isIdle()) return Promise.resolve();
        return new Promise((resolve) => this.idleWaiters.push(resolve));
    }

    private push(attempt: Attempt): void {
        this.pending.push(attempt);
        if (this.draining) return;
        this.draining = true;
        this.timer.defer(() => void this.drain(), DeferredCommandQueueInProcess.NOW);
    }

    private async drain(): Promise<void> {
        const next = this.pending.shift();
        if (!next) return this.stopDraining();
        await this.context.restore(next.logFields, () =>
            this.process(next).catch((error: unknown) => this.logLost(next, error)),
        );
        return this.drain();
    }

    private logLost({ deferred }: Attempt, error: unknown): void {
        this.logger.error(PACKAGES_LOG_EVENTS.DEFERRED_COMMAND_LOST, { eventName: deferred.eventName }, error);
    }

    private reasonOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    private stopDraining(): void {
        this.draining = false;
        if (this.isIdle()) this.idleWaiters.splice(0).forEach((resolve) => resolve());
    }

    private isIdle(): boolean {
        return !this.draining && this.pending.length === 0 && this.scheduledRetries === 0;
    }

    private async process(attempt: Attempt): Promise<void> {
        try {
            await this.commandBus.dispatch(attempt.deferred.command);
        } catch (error: unknown) {
            await this.handleFailure({ ...attempt, firstFailedAt: attempt.firstFailedAt ?? this.clock.now() }, error);
        }
    }

    private async handleFailure(attempt: FailedAttempt, error: unknown): Promise<void> {
        if (this.policy.allowsAnotherAttemptAfter(attempt.number)) return this.retryLater(attempt);
        await this.handOver(attempt, this.reasonOf(error));
    }

    private retryLater(attempt: FailedAttempt): void {
        this.scheduledRetries += 1;
        this.timer.defer(() => {
            this.scheduledRetries -= 1;
            this.push({ ...attempt, number: attempt.number + 1 });
        }, this.policy.delayAfter(attempt.number));
    }

    private handOver({ deferred, number, firstFailedAt }: FailedAttempt, reason: string): Promise<void> {
        return this.failures.handOver({
            deferred,
            reason,
            attempts: number,
            firstFailedAt,
            lastFailedAt: this.clock.now(),
        });
    }
}
