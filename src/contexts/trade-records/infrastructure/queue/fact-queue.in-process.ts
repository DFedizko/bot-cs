import type { CommandBus } from "@/packages/application/command-bus";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import type { FactQueue, QueuedFact } from "../../application/fact-queue";
import type { TradeRecordFailedEventsDao } from "../daos/trade-record-failed-events.dao";
import type { RetryPolicy } from "./retry-policy";
import type { Timer } from "./timer";

type Attempt = { fact: QueuedFact; number: number; firstFailedAt?: number };

export class FactQueueInProcess implements FactQueue {
    static readonly ALERT = "[trade-record-alert]";
    private static readonly NOW = 0;
    private static readonly FIRST = 1;
    private readonly pending: Attempt[] = [];
    private readonly idleWaiters: (() => void)[] = [];
    private draining = false;
    private scheduledRetries = 0;

    constructor(
        private readonly commandBus: CommandBus,
        private readonly failedEvents: TradeRecordFailedEventsDao.Record,
        private readonly policy: RetryPolicy,
        private readonly timer: Timer,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    enqueue(fact: QueuedFact): void {
        this.push({ fact, number: FactQueueInProcess.FIRST });
    }

    whenIdle(): Promise<void> {
        if (this.isIdle()) return Promise.resolve();
        return new Promise((resolve) => this.idleWaiters.push(resolve));
    }

    private push(attempt: Attempt): void {
        this.pending.push(attempt);
        if (this.draining) return;
        this.draining = true;
        this.timer.defer(() => void this.drain(), FactQueueInProcess.NOW);
    }

    private async drain(): Promise<void> {
        const next = this.pending.shift();
        if (!next) return this.stopDraining();
        await this.process(next).catch((error: unknown) => this.alertLost(next, error));
        return this.drain();
    }

    private alertLost({ fact }: Attempt, error: unknown): void {
        this.logger.error(`${FactQueueInProcess.ALERT} Lost "${fact.eventName}": ${this.reasonOf(error)}`);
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
            await this.commandBus.dispatch(attempt.fact.command);
        } catch (error: unknown) {
            await this.handleFailure({ ...attempt, firstFailedAt: attempt.firstFailedAt ?? this.clock.now() }, error);
        }
    }

    private async handleFailure(attempt: Attempt, error: unknown): Promise<void> {
        if (this.policy.allowsAnotherAttemptAfter(attempt.number)) return this.retryLater(attempt);
        await this.deadLetter(attempt, this.reasonOf(error));
    }

    private retryLater(attempt: Attempt): void {
        this.scheduledRetries += 1;
        this.timer.defer(() => {
            this.scheduledRetries -= 1;
            this.push({ ...attempt, number: attempt.number + 1 });
        }, this.policy.delayAfter(attempt.number));
    }

    private async deadLetter({ fact, number, firstFailedAt }: Attempt, error: string): Promise<void> {
        const lastFailedAt = this.clock.now();
        await this.failedEvents.record({
            eventName: fact.eventName,
            payload: JSON.stringify(fact.command),
            error,
            attempts: number,
            firstFailedAt: firstFailedAt ?? lastFailedAt,
            lastFailedAt,
        });
        this.logger.error(
            `${FactQueueInProcess.ALERT} Could not record "${fact.eventName}" after ${number} attempts: ${error}`,
        );
    }
}
