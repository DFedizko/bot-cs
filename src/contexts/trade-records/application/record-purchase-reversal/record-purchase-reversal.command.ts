import { Command } from "@/packages/building-blocks/command";

export type RecordPurchaseReversalProps = {
    purchaseId: number;
    depositId: number;
    invoiceId: number;
    at: number;
};

export class RecordPurchaseReversalCommand extends Command {
    static readonly COMMAND_NAME = "record_purchase_reversal";
    readonly purchaseId: number;
    readonly depositId: number;
    readonly invoiceId: number;
    readonly at: number;

    constructor(props: RecordPurchaseReversalProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.depositId = props.depositId;
        this.invoiceId = props.invoiceId;
        this.at = props.at;
    }
}
