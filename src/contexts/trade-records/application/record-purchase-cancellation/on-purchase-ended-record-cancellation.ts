import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordPurchaseCancellationCommand } from "./record-purchase-cancellation.command";

export class OnPurchaseEndedRecordCancellation extends DeferredCommandListener<PurchaseEndedEvent> {
    subscribedTo(): string {
        return PurchaseEndedEvent.EVENT_NAME;
    }

    override async on(event: PurchaseEndedEvent): Promise<void> {
        if (event.payload.outcome === PurchaseOutcome.CANCELLED) await super.on(event);
    }

    protected toCommand({ payload }: PurchaseEndedEvent, at: number): RecordPurchaseCancellationCommand {
        const purchase = {
            accountId: payload.accountId,
            purchaseId: payload.purchaseId,
            depositId: payload.depositId,
            marketHashName: payload.marketHashName,
            purchaseCents: payload.valueCents,
            purchaseReferenceCents: payload.recommendedCents,
            wearFloat: payload.wearFloat,
            at: payload.boughtAt ?? at,
        };
        return new RecordPurchaseCancellationCommand(purchase, at);
    }

    protected happenedAtOf({ payload }: PurchaseEndedEvent): number | null {
        return payload.endedAt;
    }
}
