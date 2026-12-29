import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { ActivityListener } from "../activity.listener";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class OnSaleOfferAcceptedRecord extends ActivityListener<SaleOfferAcceptedEvent> {
    private static readonly FACT = "accepted";

    subscribedTo(): string {
        return SaleOfferAcceptedEvent.EVENT_NAME;
    }

    protected toCommand(event: SaleOfferAcceptedEvent): RecordSaleStepCommand {
        const { accountId, depositId } = event.payload;
        const at = this.happenedAt(event, event.payload.reportedAt);
        return new RecordSaleStepCommand({
            factKey: TradeFactKeys.ofDeposit(depositId, OnSaleOfferAcceptedRecord.FACT),
            accountId,
            at,
            itemId: String(depositId),
            step: "sale_accepted",
        });
    }
}
