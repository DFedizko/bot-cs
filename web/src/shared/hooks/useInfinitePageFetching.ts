import { useEffect } from "react";
import type { InfinitePage } from "@/shared/lib/infinite-scroll/infinite-page";
import type { RowSpan } from "@/shared/lib/infinite-scroll/row-span";
import { toInfiniteFetch } from "@/shared/lib/infinite-scroll/to-infinite-fetch";

export type InfinitePagesQuery<TItem> = {
    data?: { pages: Array<InfinitePage<TItem>> };
    isFetching: boolean;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    isFetchNextPageError: boolean;
    isFetchPreviousPageError: boolean;
    fetchNextPage: () => Promise<unknown>;
    fetchPreviousPage: () => Promise<unknown>;
};

type InfinitePageFetching<TItem> = {
    query: InfinitePagesQuery<TItem>;
    pages: ReadonlyArray<InfinitePage<TItem>>;
    nearby: RowSpan | null;
    jumpTo: (page: number) => void;
};

export function useInfinitePageFetching<TItem>({ query, pages, nearby, jumpTo }: InfinitePageFetching<TItem>) {
    const firstRow = nearby?.first;
    const lastRow = nearby?.last;
    const firstKept = pages.at(0);
    const lastKept = pages.at(-1);
    const { isFetching, hasNextPage, hasPreviousPage, fetchNextPage, fetchPreviousPage } = query;
    const { isFetchNextPageError, isFetchPreviousPageError } = query;
    useEffect(() => {
        if (isFetching || firstRow === undefined || lastRow === undefined || !firstKept || !lastKept) return;
        const fetch = toInfiniteFetch({
            rows: { first: firstRow, last: lastRow },
            kept: { first: firstKept.page, last: lastKept.page },
            pageSize: firstKept.pageSize,
        });
        if (fetch.kind === "next" && hasNextPage && !isFetchNextPageError) void fetchNextPage();
        if (fetch.kind === "previous" && hasPreviousPage && !isFetchPreviousPageError) void fetchPreviousPage();
        if (fetch.kind === "jump") jumpTo(fetch.page);
    }, [
        isFetching,
        isFetchNextPageError,
        isFetchPreviousPageError,
        firstRow,
        lastRow,
        firstKept,
        lastKept,
        hasNextPage,
        hasPreviousPage,
        fetchNextPage,
        fetchPreviousPage,
        jumpTo,
    ]);
}
