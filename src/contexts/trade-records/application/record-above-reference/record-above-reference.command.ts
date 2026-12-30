import { Command } from "@/packages/building-blocks/command";

export type RecordAboveReferenceProps = {
    purchaseId: number;
    depositId?: number;
    invoiceId?: number;
    aboveReferenceBps: number;
    at: number;
};

export class RecordAboveReferenceCommand extends Command {
    static readonly COMMAND_NAME = "record_above_reference";
    readonly purchaseId: number;
    readonly depositId?: number;
    readonly invoiceId?: number;
    readonly aboveReferenceBps: number;
    readonly at: number;

    constructor(props: RecordAboveReferenceProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.depositId = props.depositId;
        this.invoiceId = props.invoiceId;
        this.aboveReferenceBps = props.aboveReferenceBps;
        this.at = props.at;
    }
}
