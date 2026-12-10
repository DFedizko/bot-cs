import type { DeferredCommandQueue } from "@/packages/application/deferred-command-queue";
import { OnOrderPaidShip } from "./__stubs__/on-order-paid-ship.deferred-listener";
import { OrderPaidEvent } from "./__mocks__/order-paid.event";
import { ShipOrderCommand } from "../infrastructure/deferred-command/__stubs__/ship-order.command";

const ORDER_ID = 42;
const PUBLISHED_AT = Date.parse("2026-12-09T12:00:00.000Z");
const PAID_AT = PUBLISHED_AT - 60_000;

const queueStub = () => ({ enqueue: jest.fn() }) satisfies DeferredCommandQueue;
const orderPaid = (paidAt: number | null) => new OrderPaidEvent({ orderId: ORDER_ID, paidAt }, new Date(PUBLISHED_AT));

describe("DeferredCommandListener", () => {
    it("Should enqueue the command the event turns into, named after the event", async () => {
        const queue = queueStub();

        await new OnOrderPaidShip(queue).on(orderPaid(PAID_AT));

        expect(queue.enqueue).toHaveBeenCalledWith({
            eventName: OrderPaidEvent.EVENT_NAME,
            command: new ShipOrderCommand(ORDER_ID),
        });
    });

    it("Should date the command when the event says it happened", async () => {
        const listener = new OnOrderPaidShip(queueStub());

        await listener.on(orderPaid(PAID_AT));

        expect(listener.datedAt).toEqual([PAID_AT]);
    });

    it("Should date the command when the event was published if it says nothing", async () => {
        const listener = new OnOrderPaidShip(queueStub());

        await listener.on(orderPaid(null));

        expect(listener.datedAt).toEqual([PUBLISHED_AT]);
    });

    it("Should have enqueued the command by the time it returns", () => {
        const queue = queueStub();

        void new OnOrderPaidShip(queue).on(orderPaid(PAID_AT));

        expect(queue.enqueue).toHaveBeenCalledTimes(1);
    });
});
