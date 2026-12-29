import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { ActivityListener } from "../activity.listener";
import { PurchaseAliases } from "../account-activity/purchase-aliases";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordPurchaseStepCommand } from "./record-purchase-step.command";

export class OnPurchaseEndedRecord extends ActivityListener<PurchaseEndedEvent> {
    private static readonly RECEIVED = "received";
    private static readonly CANCELLED = "cancelled";

    subscribedTo(): string {
        return PurchaseEndedEvent.EVENT_NAME;
    }

    protected toCommand(event: PurchaseEndedEvent): RecordPurchaseStepCommand {
        const { accountId, purchaseId, depositId, outcome, endedAt, valueCents, marketHashName } = event.payload;
        const isCompleted = outcome === PurchaseOutcome.COMPLETED;
        const { RECEIVED, CANCELLED } = OnPurchaseEndedRecord;
        return new RecordPurchaseStepCommand({
            factKey: TradeFactKeys.ofPurchase(purchaseId, isCompleted ? RECEIVED : CANCELLED),
            accountId,
            at: this.happenedAt(event, endedAt),
            itemId: String(depositId),
            alias: PurchaseAliases.idOf(purchaseId),
            itemName: marketHashName,
            step: isCompleted ? "received" : "purchase_cancelled",
            priceCents: valueCents,
        });
    }
}
