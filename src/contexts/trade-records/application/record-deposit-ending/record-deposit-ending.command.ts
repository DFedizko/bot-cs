import { Command } from "@/packages/building-blocks/command";
import type { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";

export type RecordDepositEndingProps = {
    depositId: number;
    invoiceId?: number;
    ending: DepositEnding;
    at: number;
};

export class RecordDepositEndingCommand extends Command {
    static readonly COMMAND_NAME = "record_deposit_ending";
    readonly depositId: number;
    readonly invoiceId?: number;
    readonly ending: DepositEnding;
    readonly at: number;

    constructor(props: RecordDepositEndingProps) {
        super();
        this.depositId = props.depositId;
        this.invoiceId = props.invoiceId;
        this.ending = props.ending;
        this.at = props.at;
    }
}
