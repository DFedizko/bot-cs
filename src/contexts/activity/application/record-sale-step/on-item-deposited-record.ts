import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import { ActivityListener } from "../activity.listener";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class OnItemDepositedRecord extends ActivityListener<ItemDepositedEvent> {
    private static readonly FACT = "listed";

    subscribedTo(): string {
        return ItemDepositedEvent.EVENT_NAME;
    }

    protected toCommand(event: ItemDepositedEvent): RecordSaleStepCommand {
        const { accountId, depositId, marketHashName, priceCents } = event.payload;
        const at = this.happenedAt(event, event.payload.reportedAt);
        return new RecordSaleStepCommand({
            factKey: TradeFactKeys.ofDeposit(depositId, `${OnItemDepositedRecord.FACT}:${at}`),
            accountId,
            at,
            itemId: String(depositId),
            step: "listed",
            itemName: marketHashName,
            priceCents,
        });
    }
}
