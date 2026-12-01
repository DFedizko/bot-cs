import { useInfiniteQuery } from "@tanstack/react-query";
import { nextCatalogPage } from "../../model/next-catalog-page";
import { previousCatalogPage } from "../../model/previous-catalog-page";
import type { CatalogService } from "../ports/catalog.service";
import { catalogKey } from "./catalog-key";

const CATALOG_MAX_PAGES = 4;
const QUERY_PART = 1;

export function useCatalogSearchQuery(service: CatalogService, query: string | null, startPage: number) {
    return useInfiniteQuery({
        queryKey: catalogKey(query, startPage),
        queryFn: ({ pageParam }) => service.search(query ?? "", pageParam),
        initialPageParam: startPage,
        getNextPageParam: nextCatalogPage,
        getPreviousPageParam: previousCatalogPage,
        maxPages: CATALOG_MAX_PAGES,
        enabled: query !== null,
        placeholderData: (previous, previousQuery) =>
            previousQuery?.queryKey[QUERY_PART] === query ? previous : undefined,
    });
}
