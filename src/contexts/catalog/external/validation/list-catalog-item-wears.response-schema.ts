import z from "zod";
import type { ListCatalogItemWearsResponse } from "../../application/list-catalog-item-wears/list-catalog-item-wears.response";
import { CATALOG_ITEM_WEARS_FOUND } from "../../infrastructure/docs/list-catalog-item-wears.route-doc";
import { catalogItemSchema } from "./catalog-item.schema";

export const itemWearsResponseSchema = z
    .object({
        items: z.array(catalogItemSchema).meta({
            description: "One catalog item per wear, Factory New first",
            examples: [CATALOG_ITEM_WEARS_FOUND.items],
        }),
    })
    .meta({ examples: [CATALOG_ITEM_WEARS_FOUND] }) satisfies z.ZodType<ListCatalogItemWearsResponse>;
