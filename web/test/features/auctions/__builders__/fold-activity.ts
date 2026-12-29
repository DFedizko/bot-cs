import type { ActivityEntry } from "@/features/auctions/model/activity/activity-entry";
import type { ActivityState } from "@/features/auctions/model/activity/activity-state";
import { applyActivityMessage } from "@/features/auctions/model/activity/apply-activity-message";
import type { PresentState } from "@/features/auctions/model/activity/present-state";
import { entryMessages, stateMessage } from "./activity-messages.builder";

export function foldActivity(entries: Array<ActivityEntry>, present: Partial<PresentState> = {}): ActivityState {
    const messages = [stateMessage(present), ...entryMessages(...entries)];
    const state = messages.reduce<ActivityState | null>(applyActivityMessage, null);
    if (!state) throw new Error("A stream always starts with the present state");
    return state;
}
