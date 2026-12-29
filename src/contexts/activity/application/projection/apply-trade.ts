import type { TradeEntry, TradeKind } from "../activity-entry";
import type { ActivityState } from "./activity-state";
import { finishSkin, isEnding, noteOutcome, updateSkin } from "./skin-steps";

const PROOFS_OF_PURCHASE: readonly TradeKind[] = ["bought", "awaiting_offer", "received"];

const noteResult = (state: ActivityState, entry: TradeEntry): ActivityState => {
    if (entry.kind === "credited") return noteOutcome(state, entry, "sold");
    return PROOFS_OF_PURCHASE.includes(entry.kind) ? noteOutcome(state, entry, "won") : state;
};

export const applyTrade = (state: ActivityState, entry: TradeEntry): ActivityState => {
    const { kind, priceCents, profitCents, until } = entry;
    if (isEnding(kind)) return noteResult(finishSkin(state, entry, { priceCents, profitCents }), entry);
    const updated = updateSkin(state, entry, (skin) => ({
        priceCents: priceCents ?? skin.priceCents,
        until: until ?? skin.until,
    }));
    return noteResult(updated, entry);
};
