import type {
    ActivityEntry,
    AuctionEndedEntry,
    ConnectionEntry,
    DecidedEntry,
    PauseEntry,
    TradeEntry,
} from "./activity-entry";
import type { ActivityState } from "./activity-state";
import { advanceSkin } from "./advance-skin";
import { countOutcome } from "./count-outcome";
import { dropAbandonedSkins } from "./drop-abandoned-skins";
import { finishSkin } from "./finish-skin";
import { isEnding } from "./is-ending";
import type { StepName } from "./skin-step";

const PROOFS_OF_PURCHASE: ReadonlyArray<StepName> = ["bought", "awaiting_offer", "received"];

const countChecked = (state: ActivityState, count: number): ActivityState => ({
    ...state,
    quiet: { ...state.quiet, checkedItems: state.quiet.checkedItems + count },
});

const changeConnection = (state: ActivityState, { kind, at, attempt }: ConnectionEntry): ActivityState => {
    const isConnected = kind === "online";
    const isSame = state.connection?.isConnected === isConnected;
    return { ...state, connection: { isConnected, attempt, since: isSame ? (state.connection?.since ?? at) : at } };
};

const changePause = (state: ActivityState, { kind, at }: PauseEntry): ActivityState => {
    const paused = kind === "bidding_paused";
    return { ...state, bidding: { paused, since: paused ? at : null } };
};

const applyDecision = (state: ActivityState, entry: DecidedEntry): ActivityState => {
    const checked = countChecked(state, 1);
    if (entry.kind !== "approved") return checked;
    const lastMatchAt = Math.max(entry.at, state.quiet.lastMatchAt ?? entry.at);
    const matched = { ...checked, quiet: { ...checked.quiet, lastMatchAt } };
    return advanceSkin(matched, { ...entry, kind: entry.kind });
};

const applyAuctionEnd = (state: ActivityState, entry: AuctionEndedEntry): ActivityState => {
    const { kind, itemId } = entry;
    if (kind === "won") return countOutcome(advanceSkin(state, entry), itemId, kind);
    const finished = finishSkin(state, entry);
    if (finished === state || kind === "not_joined") return finished;
    return countOutcome(finished, itemId, kind);
};

const applyTradeStep = (state: ActivityState, entry: TradeEntry): ActivityState => {
    const { kind, itemId } = entry;
    const moved = isEnding(kind) ? finishSkin(state, entry) : advanceSkin(state, entry);
    if (kind === "credited") return countOutcome(moved, itemId, "sold");
    return PROOFS_OF_PURCHASE.includes(kind) ? countOutcome(moved, itemId, "won") : moved;
};

export function applyEntry(state: ActivityState, entry: ActivityEntry): ActivityState {
    switch (entry.kind) {
        case "seen":
            return { ...countChecked(state, entry.count), skins: dropAbandonedSkins(state.skins, entry.at) };
        case "online":
        case "offline":
            return changeConnection(state, entry);
        case "bidding_paused":
        case "bidding_resumed":
            return changePause(state, entry);
        case "approved":
        case "rejected":
        case "skipped":
            return applyDecision(state, entry);
        case "bid_placed":
        case "bid_refused":
        case "leading":
        case "outbid":
            return advanceSkin(state, entry);
        case "won":
        case "lost":
        case "left":
        case "not_joined":
            return applyAuctionEnd(state, entry);
        default:
            return applyTradeStep(state, entry);
    }
}
