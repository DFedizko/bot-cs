import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordReceiptCommand } from "./record-receipt.command";

type Records = TradeRecordRepository.GetByPurchaseId & TradeRecordRepository.Save;

export class RecordReceiptCommandHandler implements CommandHandler<RecordReceiptCommand> {
    private static readonly STEP = "received";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordReceiptCommand.COMMAND_NAME;
    }

    async handle({ purchaseId, tradeLockEndsAt, steamOfferId, at }: RecordReceiptCommand): Promise<void> {
        const fact = FactKeys.ofPurchase(purchaseId, RecordReceiptCommandHandler.STEP, at);
        const record = await this.repository.getByPurchaseId(purchaseId);
        record.receive(fact, tradeLockEndsAt, steamOfferId);
        await this.repository.save(record);
    }
}
