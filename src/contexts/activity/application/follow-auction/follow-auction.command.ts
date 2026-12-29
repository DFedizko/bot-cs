import type { Bidder } from "../account-activity/bid-ladder";
import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type FollowAuctionProps = ActivityCommandProps & {
    itemId: string;
    itemName: string | null;
    leader: Bidder;
    highestBidCents: number;
    numberOfBids: number | null;
    maxCents: number;
    endsAt: number;
};

export class FollowAuctionCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_follow_auction";
    readonly itemId: string;
    readonly itemName: string | null;
    readonly leader: Bidder;
    readonly highestBidCents: number;
    readonly numberOfBids: number | null;
    readonly maxCents: number;
    readonly endsAt: number;

    constructor(props: FollowAuctionProps) {
        super(props);
        this.itemId = props.itemId;
        this.itemName = props.itemName;
        this.leader = props.leader;
        this.highestBidCents = props.highestBidCents;
        this.numberOfBids = props.numberOfBids;
        this.maxCents = props.maxCents;
        this.endsAt = props.endsAt;
    }
}
