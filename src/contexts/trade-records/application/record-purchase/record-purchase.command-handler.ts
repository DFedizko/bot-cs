import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecord } from "../../domain/trade-record/trade-record";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordPurchaseCommand } from "./record-purchase.command";

type Records = TradeRecordRepository.FindByPurchaseId & TradeRecordRepository.Save;

export class RecordPurchaseCommandHandler implements CommandHandler<RecordPurchaseCommand> {
    private static readonly OPENED = "opened";
    private static readonly RECEIVING = "receiving";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordPurchaseCommand.COMMAND_NAME;
    }

    async handle(command: RecordPurchaseCommand): Promise<void> {
        const receiving = FactKeys.ofPurchase(command.purchaseId, RecordPurchaseCommandHandler.RECEIVING, command.at);
        const record = await this.findOrOpen(command);
        record.startReceiving(receiving);
        await this.repository.save(record);
    }

    private async findOrOpen({ at, ...purchase }: RecordPurchaseCommand): Promise<TradeRecord> {
        const known = await this.repository.findByPurchaseId(purchase.purchaseId);
        if (known) return known;
        return TradeRecord.open(
            {
                accountId: purchase.accountId,
                marketHashName: purchase.marketHashName,
                wearFloat: purchase.wearFloat,
                purchaseId: purchase.purchaseId,
                purchaseCents: purchase.purchaseCents,
                recommendedCents: purchase.recommendedCents,
            },
            FactKeys.ofPurchase(purchase.purchaseId, RecordPurchaseCommandHandler.OPENED, at),
        );
    }
}
