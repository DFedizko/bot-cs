import { Command } from "@/packages/building-blocks/command";

export class MarkSaleSentCommand extends Command {
    static readonly COMMAND_NAME = "mark_sale_sent";

    constructor(
        public readonly accountId: number,
        public readonly depositId: number,
        public readonly tradeOfferId: string,
    ) {
        super();
    }
}
