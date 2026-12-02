import { Command } from "@/packages/building-blocks/command";
import type { DepositItemDTO } from "../deposit-actions.gateway";

export class DepositItemsCommand extends Command {
    static readonly COMMAND_NAME = "deposit_items";

    constructor(
        public readonly accountId: number,
        public readonly items: readonly DepositItemDTO[],
    ) {
        super();
    }
}
