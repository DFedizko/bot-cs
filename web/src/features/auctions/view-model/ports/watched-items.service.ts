import { definePort } from "@/shared/lib/define-port";

const WATCHED_ITEMS_SERVICE_PORT = "WatchedItemsService";

export interface WatchedItemsService {
    count: (accountId: string) => Promise<number>;
}

export const { Provider: WatchedItemsServiceProvider, usePort: useWatchedItemsService } =
    definePort<WatchedItemsService>(WATCHED_ITEMS_SERVICE_PORT);
