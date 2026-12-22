import { DEPOSIT_LOG_EVENTS } from "../../application/deposit.log-events";
import type { Logger } from "@/packages/application/logger";
import type { DepositReconciler } from "../../application/reconcile-deposits/deposit.reconciler";

export class DepositsStartupController {
    constructor(
        private readonly reconciler: DepositReconciler,
        private readonly logger: Logger,
    ) {}

    async resume(accountId: number): Promise<void> {
        try {
            await this.reconciler.reconcile(accountId);
        } catch (error: unknown) {
            this.logger.error(DEPOSIT_LOG_EVENTS.RESUME_FAILED, { accountId }, error);
        }
    }
}
