import type { ActivityState } from "./activity-state";
import { createSkin } from "./create-skin";
import { hasEndedBefore } from "./has-ended-before";
import { moveSkin } from "./move-skin";
import type { StepName } from "./skin-step";
import { takeNews } from "./take-news";
import type { SkinEntry } from "./take-news";

const SKINS_LIMIT = 100;

export function advanceSkin(state: ActivityState, entry: SkinEntry & { kind: StepName }): ActivityState {
    const { itemId, itemName, at } = entry;
    const step = { step: entry.kind, at };
    const known = state.skins.find((skin) => skin.itemId === itemId);
    const earlier = state.finished.find((skin) => skin.itemId === itemId);
    if (!known && hasEndedBefore(step, earlier)) return state;
    const skin = known ?? createSkin({ itemId, itemName, details: earlier?.details ?? null, ...step });
    const moved = takeNews(moveSkin(skin, step, itemName), entry);
    const skins = known
        ? state.skins.map((shown) => (shown === known ? moved : shown))
        : [...state.skins, moved].slice(-SKINS_LIMIT);
    return {
        ...state,
        skins,
        finished: earlier ? state.finished.filter((ended) => ended !== earlier) : state.finished,
    };
}
