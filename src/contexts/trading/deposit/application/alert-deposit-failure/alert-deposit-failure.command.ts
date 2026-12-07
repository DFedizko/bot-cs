import { Command } from "@/packages/building-blocks/command";
import type { DepositFailureNotice } from "./deposit-failure-notice";

type CommandProps = {
    accountId: number;
    failures: DepositFailureNotice[];
};

export class AlertDepositFailureCommand extends Command {
    static readonly COMMAND_NAME = "alert_deposit_failure";
    public readonly accountId: number;
    public readonly failures: DepositFailureNotice[];

    constructor(props: CommandProps) {
        super();
        this.accountId = props.accountId;
        this.failures = props.failures;
    }
}
