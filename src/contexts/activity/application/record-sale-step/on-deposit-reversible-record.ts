import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { ActivityListener } from "../activity.listener";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class OnDepositReversibleRecord extends ActivityListener<DepositReversibleEvent> {
    private static readonly FACT = "reversible";

    subscribedTo(): string {
        return DepositReversibleEvent.EVENT_NAME;
    }

    protected toCommand(event: DepositReversibleEvent): RecordSaleStepCommand {
        const { accountId, depositId, reversalWindowEndsAt } = event.payload;
        const at = this.happenedAt(event, event.payload.reportedAt);
        return new RecordSaleStepCommand({
            factKey: TradeFactKeys.ofDeposit(depositId, OnDepositReversibleRecord.FACT),
            accountId,
            at,
            itemId: String(depositId),
            step: "held",
            until: reversalWindowEndsAt,
        });
    }
}
