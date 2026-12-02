import { Command } from "@/packages/building-blocks/command";

export class UpdateDepositPriceCommand extends Command {
    static readonly COMMAND_NAME = "update_deposit_price";

    constructor(
        public readonly accountId: number,
        public readonly depositId: number,
        public readonly coinValue: number,
    ) {
        super();
    }
}
