import { Command } from "@/packages/building-blocks/command";
import type { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";

export class SettleReservationCommand extends Command {
    static readonly COMMAND_NAME = "settle_reservation";

    constructor(
        readonly accountId: number,
        readonly depositId: number,
        readonly outcome: PurchaseOutcome,
    ) {
        super();
    }
}
