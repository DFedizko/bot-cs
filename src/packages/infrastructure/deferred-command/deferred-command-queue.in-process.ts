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
type IdleWaiter = { eventName: string | undefined; resolve: () => void };

export class DeferredCommandQueueInProcess implements DeferredCommandQueue {
    private static readonly NOW = 0;
    private static readonly FIRST = 1;
    private readonly pending: Attempt[] = [];
    private readonly unsettled = new Set<DeferredCommand>();
    private idleWaiters: IdleWaiter[] = [];
    private draining = false;

    constructor(
        private readonly commandBus: CommandBus,
        private readonly failures: DeferredCommandFailures,
        private readonly policy: RetryPolicy,
        private readonly timer: Timer,
        private readonly clock: Clock,
        private readonly logger: Logger,
        private readonly context: LogContext,
    ) {}

    enqueue(received: DeferredCommand): void {
        const deferred = { ...received };
        this.unsettled.add(deferred);
        const logFields = { ...this.context.fields(), [CAUSED_BY]: deferred.eventName };
        this.push({ deferred, number: DeferredCommandQueueInProcess.FIRST, logFields });
    }

    whenIdle(eventName?: string): Promise<void> {
        if (this.isIdle(eventName)) return Promise.resolve();
        return new Promise((resolve) => this.idleWaiters.push({ eventName, resolve }));
    }

    private isIdle(eventName?: string): boolean {
        return ![...this.unsettled].some((deferred) => eventName === undefined || deferred.eventName === eventName);
    }

    private push(attempt: Attempt): void {
        this.pending.push(attempt);
        if (this.draining) return;
        this.draining = true;
        this.timer.defer(() => void this.drain(), DeferredCommandQueueInProcess.NOW);
    }

    private async drain(): Promise<void> {
        const next = this.pending.shift();
        if (!next) {
            this.draining = false;
            return;
        }
        await this.context.restore(next.logFields, () =>
            this.process(next).catch((error: unknown) => this.loseCommand(next, error)),
        );
        return this.drain();
    }

    private loseCommand({ deferred }: Attempt, error: unknown): void {
        this.logger.error(PACKAGES_LOG_EVENTS.DEFERRED_COMMAND_LOST, { eventName: deferred.eventName }, error);
        this.settle(deferred);
    }

    private settle(deferred: DeferredCommand): void {
        this.unsettled.delete(deferred);
        const idle = this.idleWaiters.filter(({ eventName }) => this.isIdle(eventName));
        this.idleWaiters = this.idleWaiters.filter((waiter) => !idle.includes(waiter));
        idle.forEach(({ resolve }) => resolve());
    }

    private async process(attempt: Attempt): Promise<void> {
        try {
            await this.commandBus.dispatch(attempt.deferred.command);
            this.settle(attempt.deferred);
        } catch (error: unknown) {
            await this.handleFailure({ ...attempt, firstFailedAt: attempt.firstFailedAt ?? this.clock.now() }, error);
        }
    }

    private async handleFailure(attempt: FailedAttempt, error: unknown): Promise<void> {
        if (this.policy.allowsAnotherAttemptAfter(attempt.number)) return this.retryLater(attempt);
        await this.handOver(attempt, this.reasonOf(error));
        this.settle(attempt.deferred);
    }

    private retryLater(attempt: FailedAttempt): void {
        const next = { ...attempt, number: attempt.number + 1 };
        this.timer.defer(() => this.push(next), this.policy.delayAfter(attempt.number));
    }

    private reasonOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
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
