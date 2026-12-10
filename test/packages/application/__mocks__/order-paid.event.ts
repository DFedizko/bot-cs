import { Event } from "@/packages/building-blocks/event";

export type OrderPaidPayload = { orderId: number; paidAt: number | null };

export class OrderPaidEvent extends Event<OrderPaidPayload> {
    static readonly EVENT_NAME = "order_paid";

    constructor(payload: OrderPaidPayload, ocurredAt: Date) {
        super({ name: OrderPaidEvent.EVENT_NAME, payload, ocurredAt });
    }
}
