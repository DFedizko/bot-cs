import { definePort } from "@/shared/lib/define-port";
import type { CatalogPage } from "../../model/catalog-page";
import type { CatalogWears } from "../../model/catalog-wears";

const CATALOG_SERVICE_PORT = "CatalogService";

export interface CatalogService {
    search: (query: string, page: number) => Promise<CatalogPage>;
    listWears: (marketHashName: string) => Promise<CatalogWears>;
}

export const { Provider: CatalogServiceProvider, usePort: useCatalogService } =
    definePort<CatalogService>(CATALOG_SERVICE_PORT);
