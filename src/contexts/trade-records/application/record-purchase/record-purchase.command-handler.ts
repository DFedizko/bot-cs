import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecord } from "../../domain/trade-record/trade-record";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { TradeRecordUpdater } from "../trade-record.updater";
import { RecordPurchaseCommand } from "./record-purchase.command";

export class RecordPurchaseCommandHandler implements CommandHandler<RecordPurchaseCommand> {
    private static readonly OPENED = "opened";
    private static readonly RECEIVING = "receiving";

    constructor(
        private readonly repository: TradeRecordRepository.FindByPurchaseId,
        private readonly updater: TradeRecordUpdater,
    ) {}

    subscribedTo(): string {
        return RecordPurchaseCommand.COMMAND_NAME;
    }

    handle(command: RecordPurchaseCommand): Promise<void> {
        const receiving = FactKeys.ofPurchase(command.purchaseId, RecordPurchaseCommandHandler.RECEIVING, command.at);
        return this.updater.update(
            () => this.findOrOpen(command),
            (record) => record.startReceiving(receiving),
        );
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
