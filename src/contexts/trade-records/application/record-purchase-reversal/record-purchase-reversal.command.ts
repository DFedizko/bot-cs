import { Command } from "@/packages/building-blocks/command";

export type RecordPurchaseReversalProps = {
    purchaseId: number;
    at: number;
};

export class RecordPurchaseReversalCommand extends Command {
    static readonly COMMAND_NAME = "record_purchase_reversal";
    readonly purchaseId: number;
    readonly at: number;

    constructor(props: RecordPurchaseReversalProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.at = props.at;
    }
}
