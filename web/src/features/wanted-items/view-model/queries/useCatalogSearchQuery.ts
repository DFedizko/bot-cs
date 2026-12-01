import { useQuery } from "@tanstack/react-query";
import type { CatalogService } from "../ports/catalog.service";
import { catalogKey } from "./catalog-key";

export function useCatalogSearchQuery(service: CatalogService, query: string | null) {
    return useQuery({
        queryKey: catalogKey(query),
        queryFn: () => service.search(query ?? ""),
        enabled: query !== null,
    });
}
