import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordDepositEndingCommand } from "./record-deposit-ending.command";

export class OnSaleOfferCancelledRecord extends DeferredCommandListener<SaleOfferCancelledEvent> {
    subscribedTo(): string {
        return SaleOfferCancelledEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: SaleOfferCancelledEvent, at: number): RecordDepositEndingCommand {
        return new RecordDepositEndingCommand({ depositId: payload.depositId, ending: DepositEnding.CANCELLED, at });
    }

    protected happenedAtOf({ payload }: SaleOfferCancelledEvent): number | null {
        return payload.reportedAt;
    }
}
