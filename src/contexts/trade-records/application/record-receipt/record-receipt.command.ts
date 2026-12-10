import { Command } from "@/packages/building-blocks/command";

export type RecordReceiptProps = {
    purchaseId: number;
    tradeLockEndsAt: number | null;
    at: number;
};

export class RecordReceiptCommand extends Command {
    static readonly COMMAND_NAME = "record_receipt";
    readonly purchaseId: number;
    readonly tradeLockEndsAt: number | null;
    readonly at: number;

    constructor(props: RecordReceiptProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.tradeLockEndsAt = props.tradeLockEndsAt;
        this.at = props.at;
    }
}
