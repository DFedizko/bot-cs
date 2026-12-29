import type { ActivityState } from "../activity/activity-state";

const LOST_MARKETPLACE = "The bot lost the marketplace";
const FOUND_MARKETPLACE = "The bot is connected to the marketplace";

export function describeConnection(before: ActivityState | null, after: ActivityState | null): ReadonlyArray<string> {
    const wasConnected = before?.connection?.isConnected ?? true;
    const isConnected = after?.connection?.isConnected ?? wasConnected;
    if (isConnected === wasConnected) return [];
    return [isConnected ? FOUND_MARKETPLACE : LOST_MARKETPLACE];
}
