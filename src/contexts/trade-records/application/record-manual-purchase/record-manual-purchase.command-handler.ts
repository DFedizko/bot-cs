import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecord } from "../../domain/trade-record/trade-record";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordManualPurchaseCommand } from "./record-manual-purchase.command";

type Records = TradeRecordRepository.FindByPurchaseId & TradeRecordRepository.Save;

export class RecordManualPurchaseCommandHandler implements CommandHandler<RecordManualPurchaseCommand> {
    private static readonly OPENED = "opened";
    private static readonly RECEIVING = "receiving";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordManualPurchaseCommand.COMMAND_NAME;
    }

    async handle(command: RecordManualPurchaseCommand): Promise<void> {
        const step = RecordManualPurchaseCommandHandler.RECEIVING;
        const record = await this.findOrOpen(command);
        record.startReceiving(FactKeys.ofPurchase(command.purchaseId, step, command.at));
        await this.repository.save(record);
    }

    private async findOrOpen({ at, ...purchase }: RecordManualPurchaseCommand): Promise<TradeRecord> {
        const known = await this.repository.findByPurchaseId(purchase.purchaseId);
        if (known) return known;
        return TradeRecord.openByHand(
            {
                accountId: purchase.accountId,
                marketHashName: purchase.marketHashName,
                wearFloat: purchase.wearFloat,
                purchaseId: purchase.purchaseId,
                purchaseCents: purchase.purchaseCents,
                recommendedCents: purchase.recommendedCents,
            },
            FactKeys.ofPurchase(purchase.purchaseId, RecordManualPurchaseCommandHandler.OPENED, at),
        );
    }
}
