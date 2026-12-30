import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type BiddingPauseChangedPayload = {
    accountId: number;
    paused: boolean;
    since: number | null;
    at: number;
};

export class BiddingPauseChangedEvent extends IntegrationEvent<BiddingPauseChangedPayload> {
    static readonly EVENT_NAME = "bidding_pause_changed";

    constructor(payload: BiddingPauseChangedPayload) {
        super({ name: BiddingPauseChangedEvent.EVENT_NAME, payload });
    }
}
