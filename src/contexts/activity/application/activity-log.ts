import type { ActivityEntry } from "./watch-activity/activity-entry";

export interface ActivityLog {
    append(entry: ActivityEntry): void;
}
