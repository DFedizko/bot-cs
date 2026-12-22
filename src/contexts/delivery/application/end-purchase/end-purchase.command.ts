import { Command } from "@/packages/building-blocks/command";
import type { PurchaseEndedPayload } from "@/contexts/shared-kernel/events/purchase-ended.event";

export class EndPurchaseCommand extends Command {
    static readonly COMMAND_NAME = "end_purchase";

    constructor(
        readonly purchase: PurchaseEndedPayload,
        readonly reportedStatus: string,
    ) {
        super();
    }
}
