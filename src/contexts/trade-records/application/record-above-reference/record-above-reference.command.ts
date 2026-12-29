import { Command } from "@/packages/building-blocks/command";

export type RecordAboveReferenceProps = {
    purchaseId: number;
    aboveReferenceBps: number;
    at: number;
};

export class RecordAboveReferenceCommand extends Command {
    static readonly COMMAND_NAME = "record_above_reference";
    readonly purchaseId: number;
    readonly aboveReferenceBps: number;
    readonly at: number;

    constructor(props: RecordAboveReferenceProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.aboveReferenceBps = props.aboveReferenceBps;
        this.at = props.at;
    }
}
