import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordAboveRecommendedCommand } from "./record-above-recommended.command";

type Records = TradeRecordRepository.GetByPurchaseId & TradeRecordRepository.Save;

export class RecordAboveRecommendedCommandHandler implements CommandHandler<RecordAboveRecommendedCommand> {
    private static readonly STEP = "above_recommended";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordAboveRecommendedCommand.COMMAND_NAME;
    }

    async handle({ purchaseId, aboveRecommendedBps, at }: RecordAboveRecommendedCommand): Promise<void> {
        const fact = FactKeys.ofPurchase(purchaseId, RecordAboveRecommendedCommandHandler.STEP, at);
        const record = await this.repository.getByPurchaseId(purchaseId);
        record.reportAboveRecommended(fact, aboveRecommendedBps);
        await this.repository.save(record);
    }
}
