import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordAboveReferenceCommand } from "./record-above-reference.command";

type Records = TradeRecordRepository.GetByPurchaseId & TradeRecordRepository.Save;

export class RecordAboveReferenceCommandHandler implements CommandHandler<RecordAboveReferenceCommand> {
    private static readonly STEP = "above_recommended";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordAboveReferenceCommand.COMMAND_NAME;
    }

    async handle({ purchaseId, aboveReferenceBps, at }: RecordAboveReferenceCommand): Promise<void> {
        const fact = FactKeys.ofPurchase(purchaseId, RecordAboveReferenceCommandHandler.STEP, at);
        const record = await this.repository.getByPurchaseId(purchaseId);
        record.reportAboveReference(fact, aboveReferenceBps);
        await this.repository.save(record);
    }
}
