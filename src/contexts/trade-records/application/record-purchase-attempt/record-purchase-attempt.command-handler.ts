import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { BotAttemptKind } from "../../domain/trade-record/bot-attempt";
import type { PurchaseAttemptsDao } from "../purchase-attempts.dao";
import { RecordPurchaseAttemptCommand } from "./record-purchase-attempt.command";

export class RecordPurchaseAttemptCommandHandler implements CommandHandler<RecordPurchaseAttemptCommand> {
    private static readonly KINDS: Record<PurchaseAttemptKind, BotAttemptKind> = {
        [PurchaseAttemptKind.BID]: BotAttemptKind.BID,
        [PurchaseAttemptKind.WITHDRAWAL]: BotAttemptKind.WITHDRAWAL,
    };

    constructor(private readonly attempts: PurchaseAttemptsDao.Remember) {}

    subscribedTo(): string {
        return RecordPurchaseAttemptCommand.COMMAND_NAME;
    }

    handle({ accountId, depositId, kind, valueCents, at }: RecordPurchaseAttemptCommand): Promise<void> {
        const botKind = RecordPurchaseAttemptCommandHandler.KINDS[kind];
        return this.attempts.remember({ accountId, depositId, kind: botKind, valueCents, attemptedAt: at });
    }
}
