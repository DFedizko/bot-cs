import { SALE_ALERT, SALE_LOG_EVENTS } from "../../application/sale.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { ResumeSalesCommand } from "../../application/resume-sales/resume-sales.command";
import type { ScheduledTask, Scheduler } from "../tracking/scheduler";

export class SaleOffersStartupController {
    static readonly RETRY_MS = 60_000;
    private readonly retries = new Map<number, ScheduledTask>();
    private readonly resuming = new Set<number>();

    constructor(
        private readonly scheduler: Scheduler,
        private readonly commandBus: CommandBus,
        private readonly logger: Logger,
    ) {}

    async resume(accountId: number): Promise<void> {
        if (this.resuming.has(accountId)) return;
        this.resuming.add(accountId);
        try {
            await this.commandBus.dispatch(new ResumeSalesCommand(accountId));
            this.stopRetrying(accountId);
        } catch (error) {
            this.alertAndRetry(accountId, error);
        } finally {
            this.resuming.delete(accountId);
        }
    }

    private stopRetrying(accountId: number): void {
        this.retries.get(accountId)?.cancel();
        this.retries.delete(accountId);
    }

    private alertAndRetry(accountId: number, error: unknown): void {
        if (this.retries.has(accountId))
            return this.logger.warn(SALE_LOG_EVENTS.RESUME_FAILED, { accountId, retrying: true }, error);
        this.logger.error(SALE_LOG_EVENTS.RESUME_FAILED, { accountId, alert: SALE_ALERT }, error);
        const retry = this.scheduler.every(SaleOffersStartupController.RETRY_MS, () => this.resume(accountId));
        this.retries.set(accountId, retry);
    }
}
