import z from "zod";
import type { ListCatalogItemWearsResponse } from "../../application/list-catalog-item-wears/list-catalog-item-wears.response";
import {
    CATALOG_ITEM_WEARS_FOUND,
    DOPPLER_PHASES_FOUND,
} from "../../infrastructure/docs/list-catalog-item-wears.route-doc";
import { catalogItemSchema } from "./catalog-item.schema";

export const itemWearsResponseSchema = z
    .object({
        items: z.array(catalogItemSchema).meta({
            description: "One catalog item per wear, Factory New first",
            examples: [CATALOG_ITEM_WEARS_FOUND.items],
        }),
        phases: z.array(catalogItemSchema).meta({
            description:
                "Every phase of a Doppler or Gamma Doppler in every wear it exists in, Phase 1 first, or none for an item without phases",
            examples: [DOPPLER_PHASES_FOUND.phases],
        }),
    })
    .meta({
        examples: [CATALOG_ITEM_WEARS_FOUND, DOPPLER_PHASES_FOUND],
    }) satisfies z.ZodType<ListCatalogItemWearsResponse>;
