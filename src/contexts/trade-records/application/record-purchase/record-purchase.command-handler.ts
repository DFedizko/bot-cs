import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecord, type PurchaseProps } from "../../domain/trade-record/trade-record";
import type { Fact } from "@/packages/building-blocks/fact";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { PurchaseAttemptsDao } from "../purchase-attempts.dao";
import { RecordPurchaseCommand } from "./record-purchase.command";
import { BotAttempt } from "../../domain/trade-record/bot-attempt";
import { WonByTheBot } from "../../domain/trade-record/won-by-the-bot";

type Records = TradeRecordRepository.FindByPurchaseId & TradeRecordRepository.Save;

export class RecordPurchaseCommandHandler implements CommandHandler<RecordPurchaseCommand> {
    private static readonly OPENED = "opened";
    private static readonly RECEIVING = "receiving";

    constructor(
        private readonly repository: Records,
        private readonly attempts: PurchaseAttemptsDao.FindAll,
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

    private async isWonByTheBot({ accountId, depositId, purchaseCents }: RecordPurchaseCommand): Promise<boolean> {
        const attempts = await this.attempts.findAll(accountId, depositId);
        const botAttempts = attempts.map(({ kind, valueCents }) => BotAttempt.of(kind, valueCents));
        return new WonByTheBot(botAttempts).isSatisfiedBy(purchaseCents);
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
