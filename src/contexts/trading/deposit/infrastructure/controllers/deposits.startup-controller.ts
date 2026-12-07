import type { Logger } from "@/packages/application/logger";
import type { DepositReconciler } from "../../application/reconcile-deposits/deposit.reconciler";

const UNKNOWN_REASON = "unknown error";

export class DepositsStartupController {
    constructor(
        private readonly reconciler: DepositReconciler,
        private readonly logger: Logger,
    ) {}

    async resume(accountId: number): Promise<void> {
        try {
            await this.reconciler.reconcile(accountId);
        } catch (error: unknown) {
            const reason = error instanceof Error ? error.message : UNKNOWN_REASON;
            this.logger.log(`Could not resume the deposits of account "${accountId}": ${reason}`);
        }
    }
}
