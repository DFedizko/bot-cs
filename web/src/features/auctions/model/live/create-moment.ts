import type { LoggedEntry } from "../activity/activity-entry";
import type { ActivityState } from "../activity/activity-state";
import { isEnding } from "../activity/is-ending";
import type { SkinInProgress } from "../activity/skin-in-progress";
import type { StepName } from "../activity/skin-step";
import type { LivePage } from "./live-page";
import type { Moment, PassedBid } from "./moment";
import { MOMENT_MS } from "./moment-ms";
import { toAction } from "./to-action";

type SkinNews = LoggedEntry & { itemId: string; kind: StepName };

const isSkinNews = (entry: LoggedEntry): entry is SkinNews => "itemId" in entry;

const readPrice = (entry: SkinNews) => ("highestBidCents" in entry ? entry.highestBidCents : entry.priceCents);

const keepLastView = (activity: ActivityState, entry: SkinNews): SkinInProgress | null => {
    const known = activity.skins.find(({ itemId }) => itemId === entry.itemId);
    if (!known || !(isEnding(entry.kind) || entry.kind === "won")) return null;
    const priceCents = readPrice(entry) ?? known.priceCents ?? known.highestBid?.priceCents ?? null;
    return { ...known, step: entry.kind, stepAt: entry.at, priceCents };
};

const findPassedBid = (moments: ReadonlyArray<Moment>, itemId: string): PassedBid | null => {
    const earlier = moments.find((moment) => moment.itemId === itemId);
    if (earlier?.action !== "outbid" || earlier.priceCents === null) return null;
    return { entryId: earlier.entryId, priceCents: earlier.priceCents };
};

export function createMoment({ activity, moments }: LivePage, entry: LoggedEntry, now: number): Moment | null {
    const action = toAction(entry);
    if (!activity || !action || !isSkinNews(entry) || now - entry.at > MOMENT_MS) return null;
    return {
        entryId: entry.id,
        itemId: entry.itemId,
        action,
        priceCents: readPrice(entry),
        respondedInMs: "respondedInMs" in entry ? entry.respondedInMs : null,
        passedBid: action === "counter_bid" ? findPassedBid(moments, entry.itemId) : null,
        isWaitingItsTurn: false,
        skin: keepLastView(activity, entry),
        endsAt: now + MOMENT_MS,
    };
}
