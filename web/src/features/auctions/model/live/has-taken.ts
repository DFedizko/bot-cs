import type { LoggedEntry } from "../activity/activity-entry";
import type { ActivityState } from "../activity/activity-state";

export function hasTaken({ skins, finished }: ActivityState, entry: LoggedEntry): boolean {
    if (!("itemId" in entry)) return false;
    const { itemId, kind, at } = entry;
    const skin = skins.find((known) => known.itemId === itemId);
    if (skin) return (skin.step === kind && skin.stepAt === at) || (kind === "bid_placed" && skin.step === "leading");
    return finished.some((known) => known.itemId === itemId && known.result === kind && known.endedAt === at);
}
