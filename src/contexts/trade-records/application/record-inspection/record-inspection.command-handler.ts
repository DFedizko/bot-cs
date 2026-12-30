import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordInspectionCommand } from "./record-inspection.command";

type Records = TradeRecordRepository.GetByPurchaseId & TradeRecordRepository.Save;

export class RecordInspectionCommandHandler implements CommandHandler<RecordInspectionCommand> {
    private static readonly STEP = "inspected";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordInspectionCommand.COMMAND_NAME;
    }

    async handle({ purchaseId, inspection, at }: RecordInspectionCommand): Promise<void> {
        const record = await this.repository.getByPurchaseId(purchaseId);
        record.inspectItem(FactKeys.ofPurchase(purchaseId, RecordInspectionCommandHandler.STEP, at), inspection);
        await this.repository.save(record);
    }
}
