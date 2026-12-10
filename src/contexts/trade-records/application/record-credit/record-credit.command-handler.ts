import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordCreditCommand } from "./record-credit.command";

type Records = TradeRecordRepository.GetByDepositId & TradeRecordRepository.Save;

export class RecordCreditCommandHandler implements CommandHandler<RecordCreditCommand> {
    private static readonly STEP = "credited";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordCreditCommand.COMMAND_NAME;
    }

    async handle(command: RecordCreditCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(command.depositId, RecordCreditCommandHandler.STEP, command.at);
        const record = await this.repository.getByDepositId(command.depositId);
        record.credit(fact, command.creditedCents);
        await this.repository.save(record);
    }
}
