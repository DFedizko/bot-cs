import { Command } from "@/packages/building-blocks/command";
import type { DepositStatusChange } from "./deposit-status-change";

type CommandProps = {
    accountId: number;
    changes: DepositStatusChange[];
};

export class TrackDepositUpdateCommand extends Command {
    static readonly COMMAND_NAME = "track_deposit_update";
    public readonly accountId: number;
    public readonly changes: DepositStatusChange[];

    constructor(props: CommandProps) {
        super();
        this.accountId = props.accountId;
        this.changes = props.changes;
    }
}
