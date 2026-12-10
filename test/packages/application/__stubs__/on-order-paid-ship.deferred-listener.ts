import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { OrderPaidEvent } from "../__mocks__/order-paid.event";
import { ShipOrderCommand } from "../../infrastructure/deferred-command/__stubs__/ship-order.command";

export class OnOrderPaidShip extends DeferredCommandListener<OrderPaidEvent> {
    readonly datedAt: number[] = [];

    subscribedTo(): string {
        return OrderPaidEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: OrderPaidEvent, happenedAt: number): ShipOrderCommand {
        this.datedAt.push(happenedAt);
        return new ShipOrderCommand(payload.orderId);
    }

    protected happenedAtOf({ payload }: OrderPaidEvent): number | null {
        return payload.paidAt;
    }
}
