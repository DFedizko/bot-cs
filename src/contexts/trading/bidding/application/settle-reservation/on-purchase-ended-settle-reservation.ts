import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { SettleReservationCommand } from "./settle-reservation.command";

export class OnPurchaseEndedSettleReservation implements EventListener<PurchaseEndedEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return PurchaseEndedEvent.EVENT_NAME;
    }

    async on({ payload }: PurchaseEndedEvent): Promise<void> {
        const { accountId, depositId, outcome } = payload;
        await this.commandBus.dispatch(new SettleReservationCommand(accountId, depositId, outcome));
    }
}
