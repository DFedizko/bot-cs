import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { ActivityListener } from "../activity.listener";
import type { SaleStep } from "../account-activity/skin-step";
import { TradeFactKeys } from "../trade-fact-keys";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class OnDepositEndedRecord extends ActivityListener<DepositEndedEvent> {
    private static readonly STEPS: Readonly<Record<DepositEnding, SaleStep>> = {
        [DepositEnding.CANCELLED]: "listing_cancelled",
        [DepositEnding.TIMED_OUT]: "listing_cancelled",
        [DepositEnding.DISPUTED]: "sale_disputed",
        [DepositEnding.REVERSED]: "sale_reversed",
    };

    subscribedTo(): string {
        return DepositEndedEvent.EVENT_NAME;
    }

    protected toCommand(event: DepositEndedEvent): RecordSaleStepCommand {
        const { accountId, depositId, ending, reportedAt } = event.payload;
        return new RecordSaleStepCommand({
            factKey: TradeFactKeys.ofDeposit(depositId, ending),
            accountId,
            at: this.happenedAt(event, reportedAt),
            itemId: String(depositId),
            step: OnDepositEndedRecord.STEPS[ending],
        });
    }
}
