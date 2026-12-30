import type { AuctionAction } from "../auction-action";
import type { Moment } from "./moment";

export function findPlayedAction(moment: Moment | null, playingId: string | null): AuctionAction | null {
    if (!moment || playingId === null) return null;
    if (moment.passedBid?.entryId === playingId) return "outbid";
    return moment.entryId === playingId ? moment.action : null;
}
