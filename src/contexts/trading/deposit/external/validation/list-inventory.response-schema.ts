import z from "zod";
import { paginatedSchema } from "@/packages/external/validation/paginated.schema";
import type { ListInventoryResponse } from "../../application/list-inventory/list-inventory.response";
import { INVENTORY_ITEM_EXAMPLE, INVENTORY_PAGE_EXAMPLE } from "../../infrastructure/docs/deposit.example";

const inventoryItemSchema = z
    .object({
        itemId: z
            .number()
            .int()
            .meta({ description: "The id to deposit the item with", examples: [INVENTORY_ITEM_EXAMPLE.itemId] }),
        assetId: z
            .string()
            .meta({ description: "The Steam asset id of the item", examples: [INVENTORY_ITEM_EXAMPLE.assetId] }),
        marketHashName: z
            .string()
            .meta({ description: "The market name of the item", examples: [INVENTORY_ITEM_EXAMPLE.marketHashName] }),
        marketValue: z.number().meta({
            description: "CSGOEmpire's value of the item, in coin cents",
            examples: [INVENTORY_ITEM_EXAMPLE.marketValue],
        }),
        wear: z.number().meta({ description: "The float of the item", examples: [INVENTORY_ITEM_EXAMPLE.wear] }),
        iconUrl: z
            .string()
            .meta({ description: "The Steam icon path of the item", examples: [INVENTORY_ITEM_EXAMPLE.iconUrl] }),
    })
    .meta({ examples: [INVENTORY_ITEM_EXAMPLE] });

export const listInventoryResponseSchema = paginatedSchema(
    inventoryItemSchema,
    INVENTORY_PAGE_EXAMPLE,
) satisfies z.ZodType<ListInventoryResponse>;
