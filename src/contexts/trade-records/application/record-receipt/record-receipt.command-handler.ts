import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { FactKeys } from "../fact-keys";
import type { TradeRecordLookup } from "../trade-record.lookup";
import type { TradeRecordUpdater } from "../trade-record.updater";
import { RecordReceiptCommand } from "./record-receipt.command";

export class RecordReceiptCommandHandler implements CommandHandler<RecordReceiptCommand> {
    private static readonly STEP = "received";

    constructor(
        private readonly lookup: TradeRecordLookup,
        private readonly updater: TradeRecordUpdater,
    ) {}

    subscribedTo(): string {
        return RecordReceiptCommand.COMMAND_NAME;
    }

    handle({ purchaseId, tradeLockEndsAt, at }: RecordReceiptCommand): Promise<void> {
        const fact = FactKeys.ofPurchase(purchaseId, RecordReceiptCommandHandler.STEP, at);
        return this.updater.update(
            () => this.lookup.byPurchaseId(purchaseId),
            (record) => record.receive(fact, tradeLockEndsAt),
        );
    }
}
