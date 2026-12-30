import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { EndTradeLockCommand } from "./end-trade-lock.command";
import type { TradeLockEndAnnouncer } from "./trade-lock-end.announcer";

type Records = TradeRecordRepository.GetByPurchaseId & TradeRecordRepository.Save;

export class EndTradeLockCommandHandler implements CommandHandler<EndTradeLockCommand> {
    private static readonly STEP = "unlocked";

    constructor(
        private readonly repository: Records,
        private readonly lockEnds: TradeLockEndAnnouncer,
    ) {}

    subscribedTo(): string {
        return EndTradeLockCommand.COMMAND_NAME;
    }

    async handle({ purchaseId, at }: EndTradeLockCommand): Promise<void> {
        const record = await this.repository.getByPurchaseId(purchaseId);
        const status = record.getStatus();
        record.unlock(FactKeys.ofPurchase(purchaseId, EndTradeLockCommandHandler.STEP, at));
        await this.repository.save(record);
        await this.lockEnds.announce(status, record);
    }
}
