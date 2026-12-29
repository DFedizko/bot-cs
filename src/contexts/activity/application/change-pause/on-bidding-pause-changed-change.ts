import { BiddingPauseChangedEvent } from "@/contexts/shared-kernel/events/bidding-pause-changed.event";
import { ActivityListener } from "../activity.listener";
import { ChangePauseCommand } from "./change-pause.command";

export class OnBiddingPauseChangedChange extends ActivityListener<BiddingPauseChangedEvent> {
    subscribedTo(): string {
        return BiddingPauseChangedEvent.EVENT_NAME;
    }

    protected toCommand({ eventId: factKey, payload }: BiddingPauseChangedEvent): ChangePauseCommand {
        return new ChangePauseCommand({ ...payload, factKey });
    }
}
