import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { ActivityListener } from "../activity.listener";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class OnSaleOfferCancelledRecord extends ActivityListener<SaleOfferCancelledEvent> {
    subscribedTo(): string {
        return SaleOfferCancelledEvent.EVENT_NAME;
    }

    protected toCommand(event: SaleOfferCancelledEvent): RecordSaleStepCommand {
        const { accountId, depositId } = event.payload;
        const at = this.happenedAt(event, event.payload.reportedAt);
        return new RecordSaleStepCommand({
            factKey: event.eventId,
            accountId,
            at,
            itemId: String(depositId),
            step: "sale_offer_cancelled",
        });
    }
}
