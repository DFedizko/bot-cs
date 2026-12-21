import type { Logger } from "@/packages/application/logger";
import { TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecord, type PurchaseProps } from "../../domain/trade-record/trade-record";
import type { Fact } from "@/packages/building-blocks/fact";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { PurchaseAttemptsDao } from "../purchase-attempts.dao";
import { RecordPurchaseCommand } from "./record-purchase.command";
import { BotAttempt, type BotAttemptKind } from "../../domain/trade-record/bot-attempt";
import { TradeRecordOrigin } from "../../domain/trade-record/trade-record-origin";
import { WonByTheBot } from "../../domain/trade-record/won-by-the-bot";

type LoggedAttempt = { kind: BotAttemptKind; valueCents: number | null };
type Records = TradeRecordRepository.FindByPurchaseId & TradeRecordRepository.Save;

export class RecordPurchaseCommandHandler implements CommandHandler<RecordPurchaseCommand> {
    private static readonly OPENED = "opened";
    private static readonly RECEIVING = "receiving";
    private static readonly ATTEMPT_MATCHES = "bot_attempt_matches";
    private static readonly NO_ATTEMPT = "no_bot_attempt";
    private static readonly NO_MATCH = "no_attempt_matches_price";

    constructor(
        private readonly repository: Records,
        private readonly attempts: PurchaseAttemptsDao.FindAll,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return RecordPurchaseCommand.COMMAND_NAME;
    }

    async handle(command: RecordPurchaseCommand): Promise<void> {
        const receiving = FactKeys.ofPurchase(command.purchaseId, RecordPurchaseCommandHandler.RECEIVING, command.at);
        const record = await this.findOrOpen(command);
        record.startReceiving(receiving);
        await this.repository.save(record);
    }

    private async findOrOpen(command: RecordPurchaseCommand): Promise<TradeRecord> {
        const known = await this.repository.findByPurchaseId(command.purchaseId);
        if (known) return known;
        const opened = FactKeys.ofPurchase(command.purchaseId, RecordPurchaseCommandHandler.OPENED, command.at);
        return this.open(command, opened);
    }

    private async open(command: RecordPurchaseCommand, opened: Fact): Promise<TradeRecord> {
        const purchase = this.purchaseOf(command);
        const wonByTheBot = await this.isWonByTheBot(command);
        return wonByTheBot ? TradeRecord.open(purchase, opened) : TradeRecord.openByHand(purchase, opened);
    }

    private async isWonByTheBot(command: RecordPurchaseCommand): Promise<boolean> {
        const found = await this.attempts.findAll(command.accountId, command.depositId);
        const attempts = found.map(({ kind, valueCents }) => ({ kind, valueCents }));
        const botAttempts = attempts.map(({ kind, valueCents }) => BotAttempt.of(kind, valueCents));
        const won = new WonByTheBot(botAttempts).isSatisfiedBy(command.purchaseCents);
        this.logOrigin(command, attempts, won);
        return won;
    }

    private logOrigin(command: RecordPurchaseCommand, attempts: LoggedAttempt[], won: boolean): void {
        const { accountId, depositId, purchaseId, purchaseCents } = command;
        this.logger.info(TRADE_RECORD_LOG_EVENTS.ORIGIN_DECIDED, {
            accountId,
            depositId,
            purchaseId,
            purchaseCents,
            origin: won ? TradeRecordOrigin.BOT : TradeRecordOrigin.MANUAL,
            reason: this.originReasonOf(attempts, won),
            attempts,
        });
    }

    private originReasonOf(attempts: LoggedAttempt[], won: boolean): string {
        if (won) return RecordPurchaseCommandHandler.ATTEMPT_MATCHES;
        if (!attempts.length) return RecordPurchaseCommandHandler.NO_ATTEMPT;
        return RecordPurchaseCommandHandler.NO_MATCH;
    }

    private purchaseOf(command: RecordPurchaseCommand): PurchaseProps {
        return {
            accountId: command.accountId,
            marketHashName: command.marketHashName,
            wearFloat: command.wearFloat,
            purchaseId: command.purchaseId,
            purchaseCents: command.purchaseCents,
            recommendedCents: command.recommendedCents,
        };
    }
}
