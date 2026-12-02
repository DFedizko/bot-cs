import { Command } from "@/packages/building-blocks/command";

export class AlertDepositOutcomeCommand extends Command {
    static readonly COMMAND_NAME = "alert_deposit_outcome";

    constructor(
        public readonly accountId: number,
        public readonly depositId: number,
        public readonly status: number,
        public readonly statusMessage: string,
    ) {
        super();
    }
}
