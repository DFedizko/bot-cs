import type { DeliveryStep } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import { DeliveryProgressedEvent } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import { ActivityListener } from "../activity.listener";
import { PurchaseAliases } from "../account-activity/purchase-aliases";
import type { PurchaseStep } from "../account-activity/skin-step";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordPurchaseStepCommand } from "./record-purchase-step.command";

export class OnDeliveryProgressedRecord extends ActivityListener<DeliveryProgressedEvent> {
    private static readonly STEPS: Readonly<Record<DeliveryStep, PurchaseStep>> = {
        offer_accepted: "offer_accepted",
        disputed: "purchase_disputed",
        failed: "delivery_failed",
    };

    subscribedTo(): string {
        return DeliveryProgressedEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: DeliveryProgressedEvent): RecordPurchaseStepCommand {
        const { accountId, purchaseId, step, at } = payload;
        return new RecordPurchaseStepCommand({
            factKey: TradeFactKeys.ofPurchase(purchaseId, step),
            accountId,
            at,
            itemId: PurchaseAliases.idOf(purchaseId),
            step: OnDeliveryProgressedRecord.STEPS[step],
        });
    }
}
