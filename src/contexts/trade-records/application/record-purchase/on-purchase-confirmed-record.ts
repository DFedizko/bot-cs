import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { RecordFactListener } from "../record-fact.listener";
import { RecordPurchaseCommand } from "./record-purchase.command";

export class OnPurchaseConfirmedRecord extends RecordFactListener<PurchaseConfirmedEvent> {
    subscribedTo(): string {
        return PurchaseConfirmedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: PurchaseConfirmedEvent, at: number): RecordPurchaseCommand {
        return new RecordPurchaseCommand({
            accountId: payload.accountId,
            purchaseId: payload.purchaseId,
            marketHashName: payload.marketHashName,
            purchaseCents: payload.priceCents,
            recommendedCents: payload.recommendedPriceCents,
            wearFloat: payload.wearFloat,
            at,
        });
    }

    protected reportedAtOf({ payload }: PurchaseConfirmedEvent): number | null {
        return payload.reportedAt;
    }
}
