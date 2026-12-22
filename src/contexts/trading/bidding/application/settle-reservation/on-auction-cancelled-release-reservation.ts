import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { ParticipationEndedEvent } from "../../domain/auction-participation/events/participation-ended.event";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import { SettleReservationCommand } from "./settle-reservation.command";

export class OnAuctionCancelledReleaseReservation implements EventListener<ParticipationEndedEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return ParticipationEndedEvent.EVENT_NAME;
    }

    async on({ aggregateId, payload }: ParticipationEndedEvent): Promise<void> {
        if (payload.ending !== ParticipationEnding.CANCELLED) return;
        const depositId = Number(aggregateId.getValue());
        await this.commandBus.dispatch(
            new SettleReservationCommand(payload.accountId, depositId, PurchaseOutcome.CANCELLED),
        );
    }
}
