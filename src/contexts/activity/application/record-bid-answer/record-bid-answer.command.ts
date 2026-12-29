import type { BidAnswer, BidRefusal } from "@/contexts/shared-kernel/events/bid-answered.event";
import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type RecordBidAnswerProps = ActivityCommandProps & {
    itemId: string;
    outcome: BidAnswer;
    priceCents: number;
    isCounterBid: boolean;
    respondedInMs: number | null;
    refusal: BidRefusal | null;
    availableCents: number | null;
    endsAt: number | null;
};

export class RecordBidAnswerCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_record_bid_answer";
    readonly itemId: string;
    readonly outcome: BidAnswer;
    readonly priceCents: number;
    readonly isCounterBid: boolean;
    readonly respondedInMs: number | null;
    readonly refusal: BidRefusal | null;
    readonly availableCents: number | null;
    readonly endsAt: number | null;

    constructor(props: RecordBidAnswerProps) {
        super(props);
        this.itemId = props.itemId;
        this.outcome = props.outcome;
        this.priceCents = props.priceCents;
        this.isCounterBid = props.isCounterBid;
        this.respondedInMs = props.respondedInMs;
        this.refusal = props.refusal;
        this.availableCents = props.availableCents;
        this.endsAt = props.endsAt;
    }
}
