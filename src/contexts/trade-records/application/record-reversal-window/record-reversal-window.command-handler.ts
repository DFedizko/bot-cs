import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordReversalWindowCommand } from "./record-reversal-window.command";

type Records = TradeRecordRepository.GetByDepositId & TradeRecordRepository.Save;

export class RecordReversalWindowCommandHandler implements CommandHandler<RecordReversalWindowCommand> {
    private static readonly STEP = "reversible";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordReversalWindowCommand.COMMAND_NAME;
    }

    async handle(command: RecordReversalWindowCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(command.depositId, RecordReversalWindowCommandHandler.STEP, command.at);
        const record = await this.repository.getByDepositId(command.depositId);
        record.startReversalWindow(fact, command.endsAt);
        await this.repository.save(record);
    }
}
