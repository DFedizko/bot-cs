import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordLookup } from "../trade-record.lookup";
import type { TradeRecordUpdater } from "../trade-record.updater";
import { RecordSaleCommand } from "./record-sale.command";

export class RecordSaleCommandHandler implements CommandHandler<RecordSaleCommand> {
    private static readonly STEP = "sold";

    constructor(
        private readonly lookup: TradeRecordLookup,
        private readonly updater: TradeRecordUpdater,
    ) {}

    subscribedTo(): string {
        return RecordSaleCommand.COMMAND_NAME;
    }

    handle(command: RecordSaleCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(command.depositId, RecordSaleCommandHandler.STEP, command.at);
        return this.updater.update(
            () => this.lookup.byDepositId(command.depositId),
            (record) => record.sell(fact, command.saleCents),
        );
    }
}
