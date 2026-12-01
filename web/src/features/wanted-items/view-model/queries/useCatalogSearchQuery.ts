import { useInfiniteQuery } from "@tanstack/react-query";
import type { CatalogStart } from "../../model/catalog-start";
import { nextCatalogPage } from "../../model/next-catalog-page";
import { previousCatalogPage } from "../../model/previous-catalog-page";
import type { CatalogService } from "../ports/catalog.service";
import { catalogKey } from "./catalog-key";

const CATALOG_MAX_PAGES = 4;
const QUERY_PART = 1;

export function useCatalogSearchQuery(service: CatalogService, query: string | null, start: CatalogStart) {
    return useInfiniteQuery({
        queryKey: catalogKey(query, start),
        queryFn: ({ pageParam }) => service.search(query ?? "", pageParam),
        initialPageParam: start.page,
        getNextPageParam: nextCatalogPage,
        getPreviousPageParam: previousCatalogPage,
        maxPages: CATALOG_MAX_PAGES,
        enabled: query !== null,
        placeholderData: (previous, previousQuery) =>
            previousQuery?.queryKey[QUERY_PART] === query ? previous : undefined,
    });
}
