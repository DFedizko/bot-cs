import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordPurchaseReversalCommand } from "./record-purchase-reversal.command";

type Records = TradeRecordRepository.GetByPurchaseId & TradeRecordRepository.Save;

export class RecordPurchaseReversalCommandHandler implements CommandHandler<RecordPurchaseReversalCommand> {
    private static readonly STEP = "reversed";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordPurchaseReversalCommand.COMMAND_NAME;
    }

    async handle({ purchaseId, at }: RecordPurchaseReversalCommand): Promise<void> {
        const fact = FactKeys.ofPurchase(purchaseId, RecordPurchaseReversalCommandHandler.STEP, at);
        const record = await this.repository.getByPurchaseId(purchaseId);
        record.reversePurchase(fact);
        await this.repository.save(record);
    }
}
