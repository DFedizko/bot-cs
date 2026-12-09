import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordLookup } from "../trade-record.lookup";
import type { TradeRecordUpdater } from "../trade-record.updater";
import { RecordReversalWindowCommand } from "./record-reversal-window.command";

export class RecordReversalWindowCommandHandler implements CommandHandler<RecordReversalWindowCommand> {
    private static readonly STEP = "reversible";

    constructor(
        private readonly lookup: TradeRecordLookup,
        private readonly updater: TradeRecordUpdater,
    ) {}

    subscribedTo(): string {
        return RecordReversalWindowCommand.COMMAND_NAME;
    }

    handle(command: RecordReversalWindowCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(command.depositId, RecordReversalWindowCommandHandler.STEP, command.at);
        return this.updater.update(
            () => this.lookup.byDepositId(command.depositId),
            (record) => record.startReversalWindow(fact, command.endsAt),
        );
    }
}
