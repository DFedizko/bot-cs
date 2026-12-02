import { useInfiniteQuery } from "@tanstack/react-query";
import { infinitePageOptions } from "@/shared/lib/infinite-scroll/infinite-page-options";
import type { InfiniteStart } from "@/shared/lib/infinite-scroll/infinite-start";
import type { CatalogItem } from "../../model/catalog-item";
import type { CatalogService } from "../ports/catalog.service";
import { catalogKey } from "./catalog-key";

const CATALOG_MAX_PAGES = 4;

export function useCatalogSearchQuery(service: CatalogService, query: string | null, start: InfiniteStart) {
    return useInfiniteQuery({
        queryKey: catalogKey(query, start),
        queryFn: ({ pageParam }) => service.search(query ?? "", pageParam),
        enabled: query !== null,
        ...infinitePageOptions<CatalogItem>(start, CATALOG_MAX_PAGES),
    });
}
