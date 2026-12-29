import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordPurchaseCommand } from "./record-purchase.command";

export class OnPurchaseConfirmedRecord extends DeferredCommandListener<PurchaseConfirmedEvent> {
    subscribedTo(): string {
        return PurchaseConfirmedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: PurchaseConfirmedEvent, at: number): RecordPurchaseCommand {
        return new RecordPurchaseCommand({
            accountId: payload.accountId,
            purchaseId: payload.purchaseId,
            depositId: payload.depositId,
            marketHashName: payload.marketHashName,
            purchaseCents: payload.priceCents,
            purchaseReferenceCents: payload.recommendedPriceCents,
            wearFloat: payload.wearFloat,
            itemDetails: payload.itemDetails,
            at,
        });
    }

    protected happenedAtOf({ payload }: PurchaseConfirmedEvent): number | null {
        return payload.reportedAt;
    }
}
