import { Command } from "@/packages/building-blocks/command";

export type RecordPurchaseAttemptProps = { accountId: number; depositId: number; bidCents: number | null; at: number };

export class RecordPurchaseAttemptCommand extends Command {
    static readonly COMMAND_NAME = "record_purchase_attempt";
    readonly accountId: number;
    readonly depositId: number;
    readonly bidCents: number | null;
    readonly at: number;

    constructor(props: RecordPurchaseAttemptProps) {
        super();
        this.accountId = props.accountId;
        this.depositId = props.depositId;
        this.bidCents = props.bidCents;
        this.at = props.at;
    }
}
