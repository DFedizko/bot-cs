import type { Logger } from "@/packages/application/logger";
import { TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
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

    constructor(
        private readonly attempts: PurchaseAttemptsDao.Remember,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return RecordPurchaseAttemptCommand.COMMAND_NAME;
    }

    async handle({ accountId, depositId, kind, valueCents, at }: RecordPurchaseAttemptCommand): Promise<void> {
        const botKind = RecordPurchaseAttemptCommandHandler.KINDS[kind];
        await this.attempts.remember({ accountId, depositId, kind: botKind, valueCents, attemptedAt: at });
        this.logger.info(TRADE_RECORD_LOG_EVENTS.ATTEMPT_RECORDED, { accountId, depositId, kind: botKind, valueCents });
    }
}
