import { Command } from "@/packages/building-blocks/command";

export class ShipOrderCommand extends Command {
    static readonly COMMAND_NAME = "ship_order";

    constructor(readonly orderId: number) {
        super();
    }
}

export const deferredShipment = () => ({ eventName: "order_paid", command: new ShipOrderCommand(42) });
