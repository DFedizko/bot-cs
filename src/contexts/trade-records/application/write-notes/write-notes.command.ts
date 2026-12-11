import { Command } from "@/packages/building-blocks/command";

export type WriteNotesProps = { tradeRecordId: string; notes: string };

export class WriteNotesCommand extends Command {
    static readonly COMMAND_NAME = "write_trade_record_notes";
    readonly tradeRecordId: string;
    readonly notes: string;

    constructor(props: WriteNotesProps) {
        super();
        this.tradeRecordId = props.tradeRecordId;
        this.notes = props.notes;
    }
}
