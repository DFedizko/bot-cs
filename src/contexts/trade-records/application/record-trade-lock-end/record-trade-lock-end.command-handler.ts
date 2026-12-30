import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordTradeLockEndCommand } from "./record-trade-lock-end.command";

type Records = TradeRecordRepository.GetByPurchaseId & TradeRecordRepository.Save;

export class RecordTradeLockEndCommandHandler implements CommandHandler<RecordTradeLockEndCommand> {
    private static readonly STEP = "trade_lock_end";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordTradeLockEndCommand.COMMAND_NAME;
    }

    async handle({ purchaseId, tradeLockEndsAt, at }: RecordTradeLockEndCommand): Promise<void> {
        const fact = FactKeys.ofPurchase(purchaseId, RecordTradeLockEndCommandHandler.STEP, at);
        const record = await this.repository.getByPurchaseId(purchaseId);
        record.reportTradeLockEnd(fact, tradeLockEndsAt);
        await this.repository.save(record);
    }
}
