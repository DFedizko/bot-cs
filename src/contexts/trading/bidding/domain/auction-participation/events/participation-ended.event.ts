import { DomainEvent } from "@/packages/building-blocks/domain-event";
import type { AuctionId } from "../auction-id";
import type { ParticipationEnding } from "../participation-ending";

export type ParticipationEndedPayload = { accountId: number; ending: ParticipationEnding };

export class ParticipationEndedEvent extends DomainEvent<ParticipationEndedPayload> {
    static readonly EVENT_NAME = "participation_ended";

    constructor(auctionId: AuctionId, payload: ParticipationEndedPayload) {
        super({ aggregateId: auctionId, name: ParticipationEndedEvent.EVENT_NAME, payload });
    }
}
