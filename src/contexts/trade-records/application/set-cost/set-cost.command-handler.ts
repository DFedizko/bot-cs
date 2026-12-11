import type { Clock } from "@/packages/application/clock";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecordId } from "../../domain/trade-record/trade-record-id";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { SetCostCommand } from "./set-cost.command";

type Records = TradeRecordRepository.GetById & TradeRecordRepository.Save;

export class SetCostCommandHandler implements CommandHandler<SetCostCommand> {
    private static readonly STEP = "cost";

    constructor(
        private readonly repository: Records,
        private readonly clock: Clock,
    ) {}

    subscribedTo(): string {
        return SetCostCommand.COMMAND_NAME;
    }

    async handle({ tradeRecordId, purchaseCents }: SetCostCommand): Promise<void> {
        const at = this.clock.now();
        const record = await this.repository.getById(TradeRecordId.restore(tradeRecordId));
        record.setCost(FactKeys.ofRecord(tradeRecordId, SetCostCommandHandler.STEP, at), purchaseCents);
        await this.repository.save(record);
    }
}
