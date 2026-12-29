import type { ActivityEntry } from "@/contexts/activity/application/activity-entry";
import { EMPTY_STATE, type ActivityState } from "@/contexts/activity/application/projection/activity-state";
import { applyEntry } from "@/contexts/activity/application/projection/apply-entry";

export const stateAfter = (...entries: ActivityEntry[]): ActivityState => entries.reduce(applyEntry, EMPTY_STATE);
