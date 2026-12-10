import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordDeliveryCommand } from "./record-delivery.command";

type Records = TradeRecordRepository.GetByDepositId & TradeRecordRepository.Save;

export class RecordDeliveryCommandHandler implements CommandHandler<RecordDeliveryCommand> {
    private static readonly STEP = "delivered";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordDeliveryCommand.COMMAND_NAME;
    }

    async handle(command: RecordDeliveryCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(command.depositId, RecordDeliveryCommandHandler.STEP, command.at);
        const record = await this.repository.getByDepositId(command.depositId);
        record.deliver(fact);
        await this.repository.save(record);
    }
}
