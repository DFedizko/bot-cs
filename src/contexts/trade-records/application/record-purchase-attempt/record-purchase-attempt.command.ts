import { Command } from "@/packages/building-blocks/command";

export type RecordPurchaseAttemptProps = { accountId: number; depositId: number; at: number };

export class RecordPurchaseAttemptCommand extends Command {
    static readonly COMMAND_NAME = "record_purchase_attempt";
    readonly accountId: number;
    readonly depositId: number;
    readonly at: number;

    constructor(props: RecordPurchaseAttemptProps) {
        super();
        this.accountId = props.accountId;
        this.depositId = props.depositId;
        this.at = props.at;
    }
}
