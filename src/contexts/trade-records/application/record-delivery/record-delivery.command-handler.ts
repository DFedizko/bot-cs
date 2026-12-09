import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordLookup } from "../trade-record.lookup";
import type { TradeRecordUpdater } from "../trade-record.updater";
import { RecordDeliveryCommand } from "./record-delivery.command";

export class RecordDeliveryCommandHandler implements CommandHandler<RecordDeliveryCommand> {
    private static readonly STEP = "delivered";

    constructor(
        private readonly lookup: TradeRecordLookup,
        private readonly updater: TradeRecordUpdater,
    ) {}

    subscribedTo(): string {
        return RecordDeliveryCommand.COMMAND_NAME;
    }

    handle(command: RecordDeliveryCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(command.depositId, RecordDeliveryCommandHandler.STEP, command.at);
        return this.updater.update(
            () => this.lookup.byDepositId(command.depositId),
            (record) => record.deliver(fact),
        );
    }
}
