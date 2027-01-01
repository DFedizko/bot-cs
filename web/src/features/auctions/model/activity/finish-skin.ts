import type { AuctionEndedEntry, TradeEntry } from "./activity-entry";
import type { ActivityState } from "./activity-state";
import { fillDetails } from "./fill-details";
import type { FinishedSkin } from "./finished-skin";
import { hasEndedBefore } from "./has-ended-before";
import { isEarlierStage } from "./is-earlier-stage";

const FINISHED_LIMIT = 30;

const putNewestFirst = (finished: ReadonlyArray<FinishedSkin>, skin: FinishedSkin) =>
    [skin, ...finished.filter(({ itemId }) => itemId !== skin.itemId)]
        .sort((first, second) => second.endedAt - first.endedAt)
        .slice(0, FINISHED_LIMIT);

export function finishSkin(state: ActivityState, entry: AuctionEndedEntry | TradeEntry): ActivityState {
    const { itemId, at, kind: step } = entry;
    const known = state.skins.find((skin) => skin.itemId === itemId);
    const earlier = state.finished.find((skin) => skin.itemId === itemId);
    if (known ? isEarlierStage(step, known.step) : hasEndedBefore({ step, at }, earlier)) return state;
    const ended: FinishedSkin = {
        itemId,
        itemName: known?.itemName ?? earlier?.itemName ?? entry.itemName,
        details: fillDetails(fillDetails(known?.details ?? null, earlier?.details ?? null), entry.details),
        result: step,
        priceCents: entry.priceCents ?? known?.priceCents ?? earlier?.priceCents ?? null,
        profitCents: "profitCents" in entry ? entry.profitCents : null,
        endedAt: at,
    };
    return {
        ...state,
        skins: known ? state.skins.filter((skin) => skin !== known) : state.skins,
        finished: putNewestFirst(state.finished, ended),
    };
}
