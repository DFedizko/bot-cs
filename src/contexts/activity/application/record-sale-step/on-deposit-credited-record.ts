import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { ActivityListener } from "../activity.listener";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class OnDepositCreditedRecord extends ActivityListener<DepositCreditedEvent> {
    private static readonly FACT = "credited";

    subscribedTo(): string {
        return DepositCreditedEvent.EVENT_NAME;
    }

    protected toCommand(event: DepositCreditedEvent): RecordSaleStepCommand {
        const { accountId, depositId, coinValue } = event.payload;
        const at = this.happenedAt(event, event.payload.reportedAt);
        return new RecordSaleStepCommand({
            factKey: TradeFactKeys.ofDeposit(depositId, OnDepositCreditedRecord.FACT),
            accountId,
            at,
            itemId: String(depositId),
            step: "credited",
            priceCents: coinValue,
        });
    }
}
