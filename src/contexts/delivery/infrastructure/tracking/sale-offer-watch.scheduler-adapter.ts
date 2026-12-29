import { SALE_LOG_EVENTS } from "../../application/sale.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import type { ReportedPhase, SaleOfferWatch, WatchedSaleOffer } from "../../application/sale-offer-watch";
import { ENDED_TRADE_PHASES, type SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import { CheckSaleOfferCommand } from "../../application/check-sale-offer/check-sale-offer.command";
import type { Clock } from "./clock";
import type { ScheduledTask, Scheduler } from "./scheduler";

const RATE_LIMITED = /429|rate ?limit|too many requests/i;
const BACKOFF_FACTOR = 2;
const NO_RATE_LIMITS = 0;
const NOT_PAUSED = 0;
const MS_IN_MINUTE = 60_000;
const MAX_BACKOFF_MINUTES = 10;

export class SaleOfferWatchSchedulerAdapter implements SaleOfferWatch {
    static readonly INTERVAL_MS = MS_IN_MINUTE;
    static readonly MAX_BACKOFF_MS = MAX_BACKOFF_MINUTES * MS_IN_MINUTE;
    private readonly watched = new Map<number, WatchedSaleOffer>();
    private readonly reportedPhases = new Map<number, ReportedPhase>();
    private task?: ScheduledTask;
    private passing = false;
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
        this.task ??= this.scheduler.every(SaleOfferWatchSchedulerAdapter.INTERVAL_MS, () => this.pass());
        return true;
    }

    unwatch(offer: WatchedSaleOffer): boolean {
        if (this.find(offer.depositId)?.tradeOfferId !== offer.tradeOfferId) return false;
        this.watched.delete(offer.depositId);
        this.reportedPhases.delete(offer.depositId);
        if (this.watched.size === 0) this.stopPasses();
        return true;
    }

    find(depositId: number): WatchedSaleOffer | undefined {
        const offer = this.watched.get(depositId);
        return offer && { ...offer };
    }

    reportPhase(depositId: number, phase: SaleTradePhase): void {
        if (!this.watched.has(depositId) || this.hasReportedEnd(depositId)) return;
        this.reportedPhases.set(depositId, { phase, reportedAt: this.clock.now() });
    }

    private hasReportedEnd(depositId: number): boolean {
        const reported = this.reportedPhases.get(depositId);
        return reported !== undefined && ENDED_TRADE_PHASES.includes(reported.phase);
    }

    reportedPhaseOf(depositId: number): ReportedPhase | undefined {
        const reported = this.reportedPhases.get(depositId);
        return reported && { ...reported };
    }

    private stopPasses(): void {
        this.task?.cancel();
        this.task = undefined;
    }

    private async pass(): Promise<void> {
        if (this.passing) return;
        this.passing = true;
        try {
            await [...this.watched.values()].reduce(
                (previous, offer) => previous.then(() => this.check(offer)),
                Promise.resolve(),
            );
        } finally {
            this.passing = false;
        }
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

    private canCheckInPause(offer: WatchedSaleOffer): boolean {
        return this.pausedByCsg && this.hasReportedEnd(offer.depositId);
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
