import { Command } from "@/packages/building-blocks/command";

export type RecordReversalWindowProps = {
    depositId: number;
    invoiceId?: number;
    endsAt: number | null;
    at: number;
};

export class RecordReversalWindowCommand extends Command {
    static readonly COMMAND_NAME = "record_reversal_window";
    readonly depositId: number;
    readonly invoiceId?: number;
    readonly endsAt: number | null;
    readonly at: number;

    constructor(props: RecordReversalWindowProps) {
        super();
        this.depositId = props.depositId;
        this.invoiceId = props.invoiceId;
        this.endsAt = props.endsAt;
        this.at = props.at;
    }
}
