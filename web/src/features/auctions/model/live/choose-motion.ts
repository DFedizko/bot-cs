import type { AuctionAction } from "../auction-action";
import type { PlayingMotion } from "./live-page";
import type { Moment } from "./moment";
import { MOTION_DURATIONS } from "./motion-durations";

const FIRST_TO_PLAY: ReadonlyArray<AuctionAction> = ["won", "delivery_failed", "bid_refused", "outbid", "counter_bid"];

type Candidate = Pick<PlayingMotion, "entryId" | "itemId" | "action">;

const rankOf = ({ action }: Candidate) => {
    const place = FIRST_TO_PLAY.indexOf(action);
    return place < 0 ? FIRST_TO_PLAY.length : place;
};

const startWith = (arrivals: ReadonlyArray<Moment>, { entryId, itemId, action, passedBid }: Moment): Candidate =>
    passedBid && arrivals.some((arrival) => arrival.entryId === passedBid.entryId)
        ? { entryId: passedBid.entryId, itemId, action: "outbid" }
        : { entryId, itemId, action };

type Choice = { playing: PlayingMotion | null; arrivals: ReadonlyArray<Moment>; shown: ReadonlyArray<Moment> };

export function chooseMotion({ playing, arrivals, shown }: Choice, now: number): PlayingMotion | null {
    const active = playing && playing.endsAt > now ? playing : null;
    const arrived = shown.filter((moment) => arrivals.includes(moment));
    const candidates = arrived.map((moment) => startWith(arrivals, moment));
    const [best] = candidates.sort((first, second) => rankOf(first) - rankOf(second)) as [Candidate?];
    if (!best || (active && rankOf(best) >= rankOf(active))) return active;
    return { ...best, endsAt: now + MOTION_DURATIONS[best.action] };
}
