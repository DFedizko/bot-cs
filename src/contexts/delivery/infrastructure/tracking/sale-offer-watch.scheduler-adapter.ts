import { SALE_LOG_EVENTS } from "../../application/sale.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import type { ReportedPhase, SaleOfferWatch, WatchedSaleOffer } from "../../application/sale-offer-watch";
import { SaleOfferFollowUpPolicy } from "../../domain/sale-offer-follow-up/sale-offer-follow-up-policy";
import {
    ENDED_TRADE_PHASES,
    SaleTradePhase,
    UNSOLD_TRADE_PHASES,
} from "../../domain/sale-offer-follow-up/sale-trade-phase";
import { CheckSaleOfferCommand } from "../../application/check-sale-offer/check-sale-offer.command";
import type { Clock } from "./clock";
import type { ScheduledTask, Scheduler } from "./scheduler";

const RATE_LIMITED = /429|rate ?limit|too many requests/i;
const BACKOFF_FACTOR = 2;
const NO_RATE_LIMITS = 0;
const NOT_PAUSED = 0;
const MS_IN_SECOND = 1000;
const MS_IN_MINUTE = 60 * MS_IN_SECOND;
const MAX_BACKOFF_MINUTES = 10;

export class SaleOfferWatchSchedulerAdapter implements SaleOfferWatch {
    static readonly INTERVAL_MS = MS_IN_MINUTE;
    static readonly DEADLINE_INTERVAL_MS = 5 * MS_IN_SECOND;
    static readonly DEADLINE_WINDOW_MS = 2 * MS_IN_MINUTE;
    static readonly MAX_BACKOFF_MS = MAX_BACKOFF_MINUTES * MS_IN_MINUTE;
    private readonly watched = new Map<number, WatchedSaleOffer>();
    private readonly reportedPhases = new Map<number, ReportedPhase>();
    private readonly deadlines = new Map<number, number>();
    private tasks: ScheduledTask[] = [];
    private rateLimits = NO_RATE_LIMITS;
    private pausedUntil = NOT_PAUSED;
    private pausedByCsg = false;

    constructor(
        private readonly scheduler: Scheduler,
        private readonly resolveBus: () => CommandBus,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    watch(offer: WatchedSaleOffer): boolean {
        if (this.find(offer.depositId)?.tradeOfferId === offer.tradeOfferId) return false;
        this.watched.set(offer.depositId, { ...offer });
        if (this.tasks.length === 0) this.startPasses();
        return true;
    }

    unwatch(offer: WatchedSaleOffer): boolean {
        if (this.find(offer.depositId)?.tradeOfferId !== offer.tradeOfferId) return false;
        this.watched.delete(offer.depositId);
        this.reportedPhases.delete(offer.depositId);
        this.deadlines.delete(offer.depositId);
        if (this.watched.size === 0) this.stopPasses();
        return true;
    }

    find(depositId: number): WatchedSaleOffer | undefined {
        const offer = this.watched.get(depositId);
        return offer && { ...offer };
    }

    reportPhase(depositId: number, phase: SaleTradePhase): void {
        if (!this.watched.has(depositId) || !this.canChangeTo(depositId, phase)) return;
        this.reportedPhases.set(depositId, { phase, reportedAt: this.clock.now() });
    }

    private canChangeTo(depositId: number, phase: SaleTradePhase): boolean {
        const known = this.reportedPhases.get(depositId)?.phase;
        if (known === SaleTradePhase.COMPLETED) return UNSOLD_TRADE_PHASES.includes(phase);
        return known === undefined || !ENDED_TRADE_PHASES.includes(known);
    }

    reportedPhaseOf(depositId: number): ReportedPhase | undefined {
        const reported = this.reportedPhases.get(depositId);
        return reported && { ...reported };
    }

    reportDeadline(depositId: number, deadlineMs: number): void {
        if (this.watched.has(depositId)) this.deadlines.set(depositId, deadlineMs);
    }

    hasDeadlinePassed(depositId: number): boolean | undefined {
        const deadlineMs = this.deadlines.get(depositId);
        return deadlineMs === undefined ? undefined : this.clock.now() >= deadlineMs;
    }

    private startPasses(): void {
        const { INTERVAL_MS, DEADLINE_INTERVAL_MS } = SaleOfferWatchSchedulerAdapter;
        this.tasks = [
            this.passEvery(INTERVAL_MS, (offer) => !this.isJustPastDeadline(offer)),
            this.passEvery(DEADLINE_INTERVAL_MS, (offer) => this.isJustPastDeadline(offer)),
        ];
    }

    private passEvery(intervalMs: number, isIncluded: (offer: WatchedSaleOffer) => boolean): ScheduledTask {
        let passing = false;
        return this.scheduler.every(intervalMs, async () => {
            if (passing) return;
            passing = true;
            try {
                await this.pass([...this.watched.values()].filter(isIncluded));
            } finally {
                passing = false;
            }
        });
    }

    private isJustPastDeadline({ depositId }: WatchedSaleOffer): boolean {
        const sinceDeadline = this.clock.now() - (this.deadlines.get(depositId) ?? Number.POSITIVE_INFINITY);
        return sinceDeadline >= 0 && sinceDeadline < SaleOfferWatchSchedulerAdapter.DEADLINE_WINDOW_MS;
    }

    private stopPasses(): void {
        this.tasks.forEach((task) => task.cancel());
        this.tasks = [];
    }

    private pass(offers: WatchedSaleOffer[]): Promise<void> {
        return offers.reduce((previous, offer) => previous.then(() => this.check(offer)), Promise.resolve());
    }

    private async check(offer: WatchedSaleOffer): Promise<void> {
        if (this.isPaused() && !this.canCheckInPause(offer)) return;
        try {
            await this.resolveBus().dispatch(new CheckSaleOfferCommand(offer));
            if (!this.isPaused()) this.rateLimits = NO_RATE_LIMITS;
        } catch (error) {
            this.onFailedCheck(offer, error);
        }
    }

    private isPaused(): boolean {
        return this.clock.now() < this.pausedUntil;
    }

    private canCheckInPause({ depositId }: WatchedSaleOffer): boolean {
        const phase = this.reportedPhases.get(depositId)?.phase;
        return this.pausedByCsg && SaleOfferFollowUpPolicy.isSettled(phase, this.hasDeadlinePassed(depositId));
    }

    private onFailedCheck(offer: WatchedSaleOffer, error: unknown): void {
        const reason = error instanceof Error ? error.message : String(error);
        const rateLimited = RATE_LIMITED.test(reason);
        const fields = { depositId: offer.depositId, tradeOfferId: offer.tradeOfferId, rateLimited };
        this.logger.warn(SALE_LOG_EVENTS.CHECK_FAILED, fields, error);
        if (!rateLimited) return;
        this.rateLimits += 1;
        this.pausedByCsg = error instanceof HttpError;
        this.pausedUntil = this.clock.now() + this.backoffMs();
    }

    private backoffMs(): number {
        const backoff = SaleOfferWatchSchedulerAdapter.INTERVAL_MS * BACKOFF_FACTOR ** this.rateLimits;
        return Math.min(backoff, SaleOfferWatchSchedulerAdapter.MAX_BACKOFF_MS);
    }
}
