import { Command } from "@/packages/building-blocks/command";

export type RecordCreditProps = {
    depositId: number;
    creditedCents: number | null;
    at: number;
};

export class RecordCreditCommand extends Command {
    static readonly COMMAND_NAME = "record_credit";
    readonly depositId: number;
    readonly creditedCents: number | null;
    readonly at: number;

    constructor(props: RecordCreditProps) {
        super();
        this.depositId = props.depositId;
        this.creditedCents = props.creditedCents;
        this.at = props.at;
    }
}
