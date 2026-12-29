import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordSaleCommand } from "./record-sale.command";

type Records = TradeRecordRepository.GetByDepositId & TradeRecordRepository.Save;

export class RecordSaleCommandHandler implements CommandHandler<RecordSaleCommand> {
    private static readonly STEP = "sold";

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordSaleCommand.COMMAND_NAME;
    }

    async handle(command: RecordSaleCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(command.depositId, RecordSaleCommandHandler.STEP, command.at);
        const record = await this.repository.getByDepositId(command.depositId);
        record.sell(fact, command.saleCents, command.saleReferenceCents);
        await this.repository.save(record);
    }
}
