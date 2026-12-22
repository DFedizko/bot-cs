import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import type { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import type { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import { EndParticipationsCommand } from "./end-participations.command";

type PurchaseEvent = PurchaseConfirmedEvent | PurchaseEndedEvent;

export class OnPurchaseEndParticipation implements EventListener<PurchaseEvent> {
    constructor(
        private readonly eventName: string,
        private readonly commandBus: CommandBus,
    ) {}

    subscribedTo(): string {
        return this.eventName;
    }

    async on(event: PurchaseEvent): Promise<void> {
        await this.commandBus.dispatch(
            new EndParticipationsCommand([event.payload.depositId], ParticipationEnding.WON),
        );
    }
}
