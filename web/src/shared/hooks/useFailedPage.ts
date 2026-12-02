import type { InfinitePage } from "@/shared/lib/infinite-scroll/infinite-page";
import type { InfinitePagesQuery } from "./useInfinitePageFetching";

const NEIGHBOUR = 1;

function findFailedPage<TItem>(query: InfinitePagesQuery<TItem>, pages: ReadonlyArray<InfinitePage<TItem>>) {
    const firstKept = pages.at(0);
    const lastKept = pages.at(-1);
    if (query.isFetchNextPageError && lastKept) return lastKept.page + NEIGHBOUR;
    if (query.isFetchPreviousPageError && firstKept) return firstKept.page - NEIGHBOUR;
    return null;
}

export function useFailedPage<TItem>(query: InfinitePagesQuery<TItem>, pages: ReadonlyArray<InfinitePage<TItem>>) {
    const retryFailedPage = () => {
        if (query.isFetchNextPageError) void query.fetchNextPage();
        if (query.isFetchPreviousPageError) void query.fetchPreviousPage();
    };
    return { failedPage: findFailedPage(query, pages), retryFailedPage };
}
