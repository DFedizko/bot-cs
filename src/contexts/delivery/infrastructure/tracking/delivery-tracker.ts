import type { DeliveryJournal } from "../../application/delivery-journal";
import { DELIVERY_LOG_EVENTS } from "../../application/delivery.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { AcceptDeliveryOfferCommand } from "../../application/accept-delivery-offer/accept-delivery-offer.command";
import { DisputeDeliveryCommand } from "../../application/dispute-delivery/dispute-delivery.command";
import { StopDeliveryTrackingCommand } from "../../application/stop-delivery-tracking/stop-delivery-tracking.command";
import type { TrackedDelivery } from "../../application/delivery-trackers";
import type { Clock } from "./clock";
import type { TrackingOptions } from "./tracking-options";

export type DeliveryTrackerDeps = {
    commandBus: CommandBus;
    clock: Clock;
    logger: Logger;
    journal: DeliveryJournal;
    options: TrackingOptions;
};

export type DeliveryTrackerFactory = (delivery: TrackedDelivery) => DeliveryTracker;

const RATE_LIMITED = /429|rate ?limit|too many requests/i;
const BACKOFF_FACTOR = 2;
const NO_RATE_LIMITS = 0;
const MAX_WAIT_PASSED = "max_wait_passed";
const MS_IN_SECOND = 1000;
const STILL_CHECKING = "still_checking";
const BACKING_OFF = "backing_off";

export class DeliveryTracker {
    private checking = false;
    private checkStartedAt = 0;
    private stopped = false;
    private rateLimits = NO_RATE_LIMITS;
    private pausedUntil: number;
    private readonly giveUpAt: number;

    constructor(
        private readonly delivery: TrackedDelivery,
        private readonly deps: DeliveryTrackerDeps,
    ) {
        this.pausedUntil = deps.clock.now();
        this.giveUpAt = Math.min(delivery.sentAt ?? deps.clock.now(), deps.clock.now()) + deps.options.maxWaitMs;
    }

    stop(): void {
        this.stopped = true;
    }

    async tick(): Promise<void> {
        if (this.stopped || this.isSkipped()) return;
        this.checking = true;
        this.checkStartedAt = this.deps.clock.now();
        try {
            await this.check();
            this.rateLimits = NO_RATE_LIMITS;
        } catch (error) {
            this.onFailedCheck(error);
        } finally {
            this.checking = false;
        }
    }

    private isSkipped(): boolean {
        if (this.checking) return this.skip(STILL_CHECKING, this.secondsTo(this.checkStartedAt));
        if (this.isPaused()) return this.skip(BACKING_OFF, this.secondsTo(this.pausedUntil));
        return false;
    }

    private skip(reason: string, seconds: number): true {
        this.deps.logger.debug(DELIVERY_LOG_EVENTS.CHECK_SKIPPED, { tradeId: this.delivery.tradeId, reason, seconds });
        return true;
    }

    private secondsTo(time: number): number {
        return Math.round(Math.abs(this.deps.clock.now() - time) / MS_IN_SECOND);
    }

    private async check(): Promise<void> {
        await this.deps.commandBus.dispatch(new AcceptDeliveryOfferCommand(this.delivery.tradeId));
        if (this.deps.clock.now() >= this.giveUpAt) await this.giveUp();
    }

    private async giveUp(): Promise<void> {
        const { tradeId, accountId } = this.delivery;
        this.deps.logger.warn(DELIVERY_LOG_EVENTS.MAX_WAIT_PASSED, { tradeId, accountId });
        try {
            await this.deps.commandBus.dispatch(new DisputeDeliveryCommand(tradeId));
        } catch (error) {
            this.deps.logger.error(DELIVERY_LOG_EVENTS.DISPUTE_FAILED, { tradeId }, error);
        } finally {
            await this.deps.commandBus.dispatch(
                new StopDeliveryTrackingCommand({ tradeId, accountId, reason: MAX_WAIT_PASSED }),
            );
        }
    }

    private reasonOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    private onFailedCheck(error: unknown): void {
        const { tradeId } = this.delivery;
        if (!RATE_LIMITED.test(this.reasonOf(error))) return this.logFailedCheck(error);
        this.rateLimits += 1;
        const backoffMs = this.backoffMs();
        this.pausedUntil = this.deps.clock.now() + backoffMs;
        this.deps.journal.rateLimited(tradeId);
        this.deps.logger.warn(
            DELIVERY_LOG_EVENTS.RATE_LIMITED,
            { tradeId, backoffMs, rateLimits: this.rateLimits },
            error,
        );
    }

    private logFailedCheck(error: unknown): void {
        this.deps.journal.checkFailed(this.delivery.tradeId);
        this.deps.logger.warn(DELIVERY_LOG_EVENTS.CHECK_FAILED, { tradeId: this.delivery.tradeId }, error);
    }

    private backoffMs(): number {
        const { checkIntervalMs, maxBackoffMs } = this.deps.options;
        return Math.min(checkIntervalMs * BACKOFF_FACTOR ** this.rateLimits, maxBackoffMs);
    }

    private isPaused(): boolean {
        return this.deps.clock.now() < this.pausedUntil;
    }
}
