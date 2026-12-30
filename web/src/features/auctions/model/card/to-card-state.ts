import type { SkinInProgress } from "../activity/skin-in-progress";
import type { StepName } from "../activity/skin-step";
import type { Moment } from "../live/moment";
import type { CardState } from "./card-state";
import { STEP_STATES } from "./step-states";

type StateOptions = { moment: Moment | null; isStale: boolean };

const COUNTER_BID: CardState = { icon: "counter", label: "Counter bid", tone: "us" };
const PAST_LABELS: Partial<Record<StepName, string>> = {
    approved: "Was matched",
    bid_placed: "Had bid",
    bid_refused: "Was refused",
    leading: "Was leading",
    outbid: "Was outbid",
};

const isCounterBid = ({ step, ladder }: SkinInProgress, moment: Moment | null) =>
    (step === "bid_placed" && ladder.ours > 1) ||
    ((step === "bid_placed" || step === "leading") && moment?.action === "counter_bid");

export function toCardState(skin: SkinInProgress, { moment, isStale }: StateOptions): CardState {
    const { step } = skin;
    if (isStale) return { icon: "waiting", label: PAST_LABELS[step] ?? STEP_STATES[step].label, tone: "quiet" };
    return isCounterBid(skin, moment) ? COUNTER_BID : STEP_STATES[step];
}
