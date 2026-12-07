import { Command } from "@/packages/building-blocks/command";

export class CancelDepositCommand extends Command {
    static readonly COMMAND_NAME = "cancel_deposit";

    constructor(
        public readonly accountId: number,
        public readonly depositId: number,
    ) {
        super();
    }
}
