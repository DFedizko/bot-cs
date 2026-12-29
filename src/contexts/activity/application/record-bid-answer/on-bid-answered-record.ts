import { BidAnsweredEvent } from "@/contexts/shared-kernel/events/bid-answered.event";
import { ActivityListener } from "../activity.listener";
import { RecordBidAnswerCommand } from "./record-bid-answer.command";

export class OnBidAnsweredRecord extends ActivityListener<BidAnsweredEvent> {
    subscribedTo(): string {
        return BidAnsweredEvent.EVENT_NAME;
    }

    protected toCommand({ eventId: factKey, payload }: BidAnsweredEvent): RecordBidAnswerCommand {
        return new RecordBidAnswerCommand({ ...payload, factKey, itemId: String(payload.itemId) });
    }
}
