import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { ActivityListener } from "../activity.listener";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class OnSaleOfferSentRecord extends ActivityListener<SaleOfferSentEvent> {
    subscribedTo(): string {
        return SaleOfferSentEvent.EVENT_NAME;
    }

    protected toCommand(event: SaleOfferSentEvent): RecordSaleStepCommand {
        const { accountId, depositId } = event.payload;
        return new RecordSaleStepCommand({
            factKey: event.eventId,
            accountId,
            at: event.ocurredAt.getTime(),
            itemId: String(depositId),
            step: "sale_offer_sent",
        });
    }
}
