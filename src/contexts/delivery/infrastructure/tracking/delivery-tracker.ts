import type { DeliveryJournal } from "../../application/delivery-journal";
import { DELIVERY_ALERT, DELIVERY_LOG_EVENTS } from "../../application/delivery.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { AcceptDeliveryOfferCommand } from "../../application/accept-delivery-offer/accept-delivery-offer.command";
import { DisputeDeliveryCommand } from "../../application/dispute-delivery/dispute-delivery.command";
import { MarkDeliveryReceivedCommand } from "../../application/mark-delivery-received/mark-delivery-received.command";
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
const DEADLINE_PASSED = "deadline_passed";
const MS_IN_SECOND = 1000;
const LAST_CHANCE_CHECKS = 4;
const STILL_CHECKING = "still_checking";
const BACKING_OFF = "backing_off";

export class DeliveryTracker {
    private checking = false;
    private disputing = false;
    private checkStartedAt = 0;
    private stopped = false;
    private receiptFailed = false;
    private rateLimits = NO_RATE_LIMITS;
    private pausedUntil: number;
    private expiresAt: number;

    constructor(
        private readonly delivery: TrackedDelivery,
        private readonly deps: DeliveryTrackerDeps,
    ) {
        this.pausedUntil = deps.clock.now();
        this.expiresAt = delivery.expiresAt ?? this.fallbackDeadline();
    }

    renewDeadline(expiresAt?: number): void {
        this.expiresAt = expiresAt ?? this.expiresAt;
    }

    stop(): void {
        this.stopped = true;
    }

    async tick(): Promise<void> {
        if (this.stopped) return;
        if (!this.isSkipped()) await this.check();
        if (!this.stopped) await this.disputeWhenDue();
    }

    private fallbackDeadline(): number {
        const now = this.deps.clock.now();
        const { fallbackWindowMs, disputeMarginMs } = this.deps.options;
        return Math.max(Math.min(this.delivery.sentAt ?? now, now) + fallbackWindowMs, now + disputeMarginMs);
    }

    private isSkipped(): boolean {
        if (this.checking) return this.skip(STILL_CHECKING, this.secondsTo(this.checkStartedAt));
        if (this.isPaused()) return this.skip(BACKING_OFF, this.secondsTo(this.pausedUntil));
        return false;
    }

    private isPaused(): boolean {
        return this.deps.clock.now() < this.pausedUntil && !this.isLastCheckPending();
    }

    private isLastCheckPending(): boolean {
        return this.isDisputeDue() && this.checkStartedAt < this.disputeAt();
    }

    private isDisputeDue(): boolean {
        return this.deps.clock.now() >= this.disputeAt();
    }

    private disputeAt(): number {
        return this.expiresAt - this.deps.options.disputeMarginMs;
    }

    private skip(reason: string, seconds: number): true {
        this.deps.logger.debug(DELIVERY_LOG_EVENTS.CHECK_SKIPPED, { tradeId: this.delivery.tradeId, reason, seconds });
        return true;
    }

    private secondsTo(time: number): number {
        return Math.round(Math.abs(this.deps.clock.now() - time) / MS_IN_SECOND);
    }

    private async check(): Promise<void> {
        this.checking = true;
        this.checkStartedAt = this.deps.clock.now();
        try {
            await this.deps.commandBus.dispatch(new AcceptDeliveryOfferCommand(this.delivery.tradeId, this.deadline()));
            await this.tellReceipt();
            this.rateLimits = NO_RATE_LIMITS;
        } catch (error) {
            this.onFailedCheck(error);
        } finally {
            this.checking = false;
        }
    }

    private async tellReceipt(): Promise<void> {
        try {
            await this.deps.commandBus.dispatch(new MarkDeliveryReceivedCommand(this.delivery.tradeId));
            this.receiptFailed = false;
        } catch (error) {
            this.receiptFailed = true;
            throw error;
        }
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

    private reasonOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    private logFailedCheck(error: unknown): void {
        this.deps.journal.checkFailed(this.delivery.tradeId);
        this.deps.logger.warn(DELIVERY_LOG_EVENTS.CHECK_FAILED, { tradeId: this.delivery.tradeId }, error);
    }

    private backoffMs(): number {
        const { checkIntervalMs, maxBackoffMs } = this.deps.options;
        return Math.min(checkIntervalMs * BACKOFF_FACTOR ** this.rateLimits, maxBackoffMs);
    }

    private async disputeWhenDue(): Promise<void> {
        if (this.deps.clock.now() >= this.expiresAt) return this.giveUp();
        if (this.isDisputeDue() && !this.isDisputeHeld()) await this.dispute();
    }

    private isDisputeHeld(): boolean {
        return this.disputing || (this.checking && !this.isLastChance());
    }

    private isLastChance(): boolean {
        const lastChanceMs = this.deps.options.checkIntervalMs * LAST_CHANCE_CHECKS;
        return this.deps.clock.now() >= this.expiresAt - lastChanceMs;
    }

    private async giveUp(): Promise<void> {
        const { tradeId, accountId } = this.delivery;
        const { RECEIPT_NOT_TOLD, DEADLINE_PASSED: NO_ITEM } = DELIVERY_LOG_EVENTS;
        this.deps.logger.error(this.receiptFailed ? RECEIPT_NOT_TOLD : NO_ITEM, this.alertFields());
        await this.deps.commandBus.dispatch(
            new StopDeliveryTrackingCommand({ tradeId, accountId, reason: DEADLINE_PASSED }),
        );
    }

    private async dispute(): Promise<void> {
        this.disputing = true;
        try {
            await this.deps.commandBus.dispatch(new DisputeDeliveryCommand(this.delivery.tradeId, this.deadline()));
        } catch (error) {
            this.deps.logger.error(DELIVERY_LOG_EVENTS.DISPUTE_FAILED, this.alertFields(), error);
        } finally {
            this.disputing = false;
        }
    }

    private alertFields() {
        const { tradeId, accountId, itemName } = this.delivery;
        return { tradeId, accountId, itemName, deadline: this.deadline(), alert: DELIVERY_ALERT };
    }

    private deadline(): string {
        return new Date(this.expiresAt).toISOString();
    }
}
