import { useQuery } from "@tanstack/react-query";
import type { CatalogService } from "../ports/catalog.service";
import { catalogWearsKey } from "./catalog-wears-key";

export function useCatalogWearsQuery(service: CatalogService, marketHashName: string | null) {
    return useQuery({
        queryKey: catalogWearsKey(marketHashName),
        queryFn: () => service.listWears(marketHashName ?? ""),
        enabled: marketHashName !== null,
        staleTime: Infinity,
    });
}
