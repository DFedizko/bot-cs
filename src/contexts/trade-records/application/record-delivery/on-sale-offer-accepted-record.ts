import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { RecordFactListener } from "../record-fact.listener";
import { RecordDeliveryCommand } from "./record-delivery.command";

export class OnSaleOfferAcceptedRecord extends RecordFactListener<SaleOfferAcceptedEvent> {
    subscribedTo(): string {
        return SaleOfferAcceptedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: SaleOfferAcceptedEvent, at: number): RecordDeliveryCommand {
        return new RecordDeliveryCommand({ depositId: payload.depositId, at });
    }

    protected reportedAtOf(): number | null {
        return RecordFactListener.SEEN_BY_THE_BOT;
    }
}
