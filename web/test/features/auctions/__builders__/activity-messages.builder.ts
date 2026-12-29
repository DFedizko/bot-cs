import type { ActivityEntry } from "@/features/auctions/model/activity/activity-entry";
import type { ActivityMessage } from "@/features/auctions/model/activity/activity-message";
import type { PresentState } from "@/features/auctions/model/activity/present-state";
import { presentStateBuilder } from "./present-state.builder";

export const stateMessage = (overrides: Partial<PresentState> = {}): ActivityMessage => ({
    name: "state",
    state: presentStateBuilder(overrides),
});

export const entryMessages = (...entries: Array<ActivityEntry>): Array<ActivityMessage> =>
    entries.map((entry, index) => ({ name: "entry", entry: { ...entry, id: `run-${index + 1}` } }));
