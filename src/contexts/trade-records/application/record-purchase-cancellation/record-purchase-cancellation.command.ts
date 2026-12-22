import { Command } from "@/packages/building-blocks/command";
import type { RecordPurchaseProps } from "../record-purchase/record-purchase.command";

export class RecordPurchaseCancellationCommand extends Command {
    static readonly COMMAND_NAME = "record_purchase_cancellation";

    constructor(
        readonly purchase: RecordPurchaseProps,
        readonly cancelledAt: number,
    ) {
        super();
    }
}
