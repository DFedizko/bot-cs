import { Command } from "@/packages/building-blocks/command";
import type { RecordPurchaseProps } from "../record-purchase/record-purchase.command";

export class RecordPurchaseCancellationCommand extends Command {
    static readonly COMMAND_NAME = "record_purchase_cancellation";
    readonly depositId: number;

    constructor(
        readonly purchase: RecordPurchaseProps,
        readonly cancelledAt: number,
        readonly invoiceId?: number,
    ) {
        super();
        this.depositId = purchase.depositId;
    }
}
