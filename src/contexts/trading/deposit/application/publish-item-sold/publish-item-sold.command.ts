import { Command } from "@/packages/building-blocks/command";

export class PublishItemSoldCommand extends Command {
    static readonly COMMAND_NAME = "publish_item_sold";

    constructor(
        public readonly accountId: number,
        public readonly depositId: number,
    ) {
        super();
    }
}
