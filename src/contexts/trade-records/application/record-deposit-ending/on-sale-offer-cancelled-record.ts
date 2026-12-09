import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { RecordFactListener } from "../record-fact.listener";
import { RecordDepositEndingCommand } from "./record-deposit-ending.command";

export class OnSaleOfferCancelledRecord extends RecordFactListener<SaleOfferCancelledEvent> {
    subscribedTo(): string {
        return SaleOfferCancelledEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: SaleOfferCancelledEvent, at: number): RecordDepositEndingCommand {
        return new RecordDepositEndingCommand({ depositId: payload.depositId, ending: DepositEnding.CANCELLED, at });
    }

    protected reportedAtOf(): number | null {
        return RecordFactListener.SEEN_BY_THE_BOT;
    }
}
