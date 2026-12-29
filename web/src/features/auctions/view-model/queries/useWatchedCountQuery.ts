import { useQuery } from "@tanstack/react-query";
import type { WatchedItemsService } from "../ports/watched-items.service";

const WATCHED_COUNT_KEY = "auctions-watched-count";

export function useWatchedCountQuery(service: WatchedItemsService, accountId: string) {
    return useQuery({ queryKey: [WATCHED_COUNT_KEY, accountId], queryFn: () => service.count(accountId) });
}
