import type z from "zod";
import { paginatedSchema } from "@/packages/external/validation/paginated.schema";
import type { SearchCatalogItemsResponse } from "../../application/search-catalog-items/search-catalog-items.response";
import { CATALOG_ITEMS_FOUND } from "../../infrastructure/docs/search-catalog-items.route-doc";
import { catalogItemSchema } from "./catalog-item.schema";

export const searchCatalogItemsResponseSchema = paginatedSchema(
    catalogItemSchema,
    CATALOG_ITEMS_FOUND,
) satisfies z.ZodType<SearchCatalogItemsResponse>;
