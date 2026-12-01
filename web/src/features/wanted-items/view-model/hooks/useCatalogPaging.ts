import { useEffect } from "react";
import type { CatalogPage } from "../../model/catalog-page";
import { toCatalogFetch } from "../../model/to-catalog-fetch";

type CatalogPagingSearch = {
    isFetching: boolean;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    fetchNextPage: () => Promise<unknown>;
    fetchPreviousPage: () => Promise<unknown>;
};

type CatalogPaging = {
    search: CatalogPagingSearch;
    pages: ReadonlyArray<CatalogPage>;
    nearby: { first: number; last: number } | null;
    jumpTo: (page: number) => void;
};

export function useCatalogPaging({ search, pages, nearby, jumpTo }: CatalogPaging) {
    const firstRow = nearby?.first;
    const lastRow = nearby?.last;
    const firstKept = pages.at(0);
    const lastKept = pages.at(-1);
    const { isFetching, hasNextPage, hasPreviousPage, fetchNextPage, fetchPreviousPage } = search;
    useEffect(() => {
        if (isFetching || firstRow === undefined || lastRow === undefined || !firstKept || !lastKept) return;
        const fetch = toCatalogFetch({
            rows: { first: firstRow, last: lastRow },
            kept: { first: firstKept.page, last: lastKept.page },
            pageSize: firstKept.pageSize,
        });
        if (fetch.kind === "next" && hasNextPage) void fetchNextPage();
        if (fetch.kind === "previous" && hasPreviousPage) void fetchPreviousPage();
        if (fetch.kind === "jump") jumpTo(fetch.page);
    }, [
        isFetching,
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
