import type { InfinitePage } from "./infinite-page";
import type { InfiniteStart } from "./infinite-start";
import { nextInfinitePage } from "./next-infinite-page";
import { previousInfinitePage } from "./previous-infinite-page";

const NO_JUMP = 0;
const UNSHOWN_PAGES_KEPT_MS = 5_000;

export const infinitePageOptions = <TItem>(start: InfiniteStart, maxPages: number) => ({
    initialPageParam: start.page,
    getNextPageParam: (lastPage: InfinitePage<TItem>) => nextInfinitePage(lastPage),
    getPreviousPageParam: (firstPage: InfinitePage<TItem>) => previousInfinitePage(firstPage),
    maxPages,
    gcTime: UNSHOWN_PAGES_KEPT_MS,
    placeholderData: <TData>(previous: TData | undefined) => (start.jump > NO_JUMP ? previous : undefined),
});
