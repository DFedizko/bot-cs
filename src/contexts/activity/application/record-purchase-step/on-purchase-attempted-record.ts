import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { ActivityListener } from "../activity.listener";
import { RecordPurchaseStepCommand } from "./record-purchase-step.command";

export class OnPurchaseAttemptedRecord extends ActivityListener<PurchaseAttemptedEvent> {
    subscribedTo(): string {
        return PurchaseAttemptedEvent.EVENT_NAME;
    }

    protected toCommand(event: PurchaseAttemptedEvent): RecordPurchaseStepCommand | null {
        const { accountId, depositId, kind, valueCents } = event.payload;
        if (kind !== PurchaseAttemptKind.WITHDRAWAL) return null;
        return new RecordPurchaseStepCommand({
            factKey: event.eventId,
            accountId,
            at: event.ocurredAt.getTime(),
            itemId: String(depositId),
            step: "bought",
            priceCents: valueCents,
        });
    }
}
