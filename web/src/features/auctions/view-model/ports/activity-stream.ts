import { definePort } from "@/shared/lib/define-port";
import type { ActivityMessage } from "../../model/activity/activity-message";

const ACTIVITY_STREAM_PORT = "ActivityStream";

export type ActivityWatcher = {
    onMessage: (message: ActivityMessage) => void;
    onOpen: () => void;
    onLost: (attempt: number) => void;
};

export interface ActivityStream {
    watch: (accountId: string, watcher: ActivityWatcher) => () => void;
}

export const { Provider: ActivityStreamProvider, usePort: useActivityStream } =
    definePort<ActivityStream>(ACTIVITY_STREAM_PORT);
