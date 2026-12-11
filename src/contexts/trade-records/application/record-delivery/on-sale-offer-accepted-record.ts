import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordDeliveryCommand } from "./record-delivery.command";

export class OnSaleOfferAcceptedRecord extends DeferredCommandListener<SaleOfferAcceptedEvent> {
    subscribedTo(): string {
        return SaleOfferAcceptedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: SaleOfferAcceptedEvent, at: number): RecordDeliveryCommand {
        return new RecordDeliveryCommand({ depositId: payload.depositId, at });
    }

    protected happenedAtOf({ payload }: SaleOfferAcceptedEvent): number | null {
        return payload.reportedAt;
    }
}
