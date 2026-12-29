import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { ActivityListener } from "../activity.listener";
import { PurchaseAliases } from "../account-activity/purchase-aliases";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordPurchaseStepCommand } from "./record-purchase-step.command";

export class OnItemReceivedRecord extends ActivityListener<ItemReceivedEvent> {
    private static readonly STEP = "received";

    subscribedTo(): string {
        return ItemReceivedEvent.EVENT_NAME;
    }

    protected toCommand({ payload, ocurredAt }: ItemReceivedEvent): RecordPurchaseStepCommand {
        const { accountId, purchaseId, tradeLockEndsAt } = payload;
        return new RecordPurchaseStepCommand({
            factKey: TradeFactKeys.ofPurchase(purchaseId, OnItemReceivedRecord.STEP),
            accountId,
            at: ocurredAt.getTime(),
            itemId: PurchaseAliases.idOf(purchaseId),
            step: OnItemReceivedRecord.STEP,
            until: tradeLockEndsAt,
        });
    }
}
