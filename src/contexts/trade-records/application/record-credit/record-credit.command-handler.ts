import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordLookup } from "../trade-record.lookup";
import type { TradeRecordUpdater } from "../trade-record.updater";
import { RecordCreditCommand } from "./record-credit.command";

export class RecordCreditCommandHandler implements CommandHandler<RecordCreditCommand> {
    private static readonly STEP = "credited";

    constructor(
        private readonly lookup: TradeRecordLookup,
        private readonly updater: TradeRecordUpdater,
    ) {}

    subscribedTo(): string {
        return RecordCreditCommand.COMMAND_NAME;
    }

    handle(command: RecordCreditCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(command.depositId, RecordCreditCommandHandler.STEP, command.at);
        return this.updater.update(
            () => this.lookup.byDepositId(command.depositId),
            (record) => record.credit(fact, command.creditedCents),
        );
    }
}
