import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { ActivityListener } from "../activity.listener";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class OnItemSoldRecord extends ActivityListener<ItemSoldEvent> {
    private static readonly FACT = "sold";

    subscribedTo(): string {
        return ItemSoldEvent.EVENT_NAME;
    }

    protected toCommand(event: ItemSoldEvent): RecordSaleStepCommand {
        const { accountId, depositId, marketHashName, coinValue } = event.payload;
        const at = this.happenedAt(event, event.payload.reportedAt);
        return new RecordSaleStepCommand({
            factKey: TradeFactKeys.ofDeposit(depositId, `${OnItemSoldRecord.FACT}:${at}`),
            accountId,
            at,
            itemId: String(depositId),
            step: "buyer_found",
            itemName: marketHashName,
            priceCents: coinValue ?? null,
        });
    }
}
