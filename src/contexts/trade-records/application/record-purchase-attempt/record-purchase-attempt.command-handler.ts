import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { PurchaseAttemptsDao } from "../purchase-attempts.dao";
import { RecordPurchaseAttemptCommand } from "./record-purchase-attempt.command";

export class RecordPurchaseAttemptCommandHandler implements CommandHandler<RecordPurchaseAttemptCommand> {
    constructor(private readonly attempts: PurchaseAttemptsDao.Remember) {}

    subscribedTo(): string {
        return RecordPurchaseAttemptCommand.COMMAND_NAME;
    }

    handle({ accountId, depositId, bidCents, at }: RecordPurchaseAttemptCommand): Promise<void> {
        return this.attempts.remember({ accountId, depositId, bidCents, attemptedAt: at });
    }
}
