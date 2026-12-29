import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { ActivityListener } from "../activity.listener";
import { PurchaseAliases } from "../account-activity/purchase-aliases";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordPurchaseStepCommand } from "./record-purchase-step.command";

export class OnPurchaseConfirmedRecord extends ActivityListener<PurchaseConfirmedEvent> {
    private static readonly FACT = "receiving";

    subscribedTo(): string {
        return PurchaseConfirmedEvent.EVENT_NAME;
    }

    protected toCommand(event: PurchaseConfirmedEvent): RecordPurchaseStepCommand {
        const { accountId, purchaseId, depositId, marketHashName, priceCents, reportedAt } = event.payload;
        return new RecordPurchaseStepCommand({
            factKey: TradeFactKeys.ofPurchase(purchaseId, OnPurchaseConfirmedRecord.FACT),
            accountId,
            at: this.happenedAt(event, reportedAt),
            itemId: String(depositId),
            alias: PurchaseAliases.idOf(purchaseId),
            itemName: marketHashName,
            step: "awaiting_offer",
            priceCents,
        });
    }
}
