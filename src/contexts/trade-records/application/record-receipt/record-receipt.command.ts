import { Command } from "@/packages/building-blocks/command";

export type RecordReceiptProps = {
    purchaseId: number;
    tradeLockEndsAt: number | null;
    steamOfferId: string | null;
    at: number;
};

export class RecordReceiptCommand extends Command {
    static readonly COMMAND_NAME = "record_receipt";
    readonly purchaseId: number;
    readonly tradeLockEndsAt: number | null;
    readonly steamOfferId: string | null;
    readonly at: number;

    constructor(props: RecordReceiptProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.tradeLockEndsAt = props.tradeLockEndsAt;
        this.steamOfferId = props.steamOfferId;
        this.at = props.at;
    }
}
