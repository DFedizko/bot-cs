import { Command } from "@/packages/building-blocks/command";

export class SellDepositNowCommand extends Command {
    static readonly COMMAND_NAME = "sell_deposit_now";

    constructor(
        public readonly accountId: number,
        public readonly depositId: number,
    ) {
        super();
    }
}
