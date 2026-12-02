import type { CatalogSearchStatus } from "./catalog-search-status";

const NONE = 0;

type CatalogSearchState = {
    query: string | null;
    searched: string | null;
    total: number | undefined;
    failed: boolean;
};

export function toCatalogSearchStatus({ query, searched, total, failed }: CatalogSearchState): CatalogSearchStatus {
    if (query === null) return "idle";
    if (query !== searched) return "loading";
    if (total === undefined) return failed ? "error" : "loading";
    return total === NONE ? "empty" : "results";
}
