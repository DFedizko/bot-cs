import { Command } from "@/packages/building-blocks/command";

export type RecordReceiptProps = {
    purchaseId: number;
    depositId?: number;
    invoiceId?: number;
    tradeLockEndsAt: number | null;
    at: number;
};

export class RecordReceiptCommand extends Command {
    static readonly COMMAND_NAME = "record_receipt";
    readonly purchaseId: number;
    readonly depositId?: number;
    readonly invoiceId?: number;
    readonly tradeLockEndsAt: number | null;
    readonly at: number;

    constructor(props: RecordReceiptProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.depositId = props.depositId;
        this.invoiceId = props.invoiceId;
        this.tradeLockEndsAt = props.tradeLockEndsAt;
        this.at = props.at;
    }
}
