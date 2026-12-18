import z from "zod";
import { itemRaritySchema } from "@/contexts/shared-kernel/external/validation/item-rarity.schema";
import { TRADE_RECORD_CATALOG_EXAMPLE as CATALOG } from "../../infrastructure/docs/trade-records-page.example";
import { tradeRecordSchemaIn } from "./trade-record.response-schema";

const IN_ASKED_CURRENCY = "in coin cents or in the minor units of the asked currency";

const catalogSchema = z
    .object({
        imageUrl: z.url().meta({
            description: "The picture of the item, on Steam's image server",
            examples: [CATALOG.imageUrl],
        }),
        rarity: itemRaritySchema.nullable().meta({
            description:
                "The rarity, as CS2 names it for the item's type (Covert for a skin, Exotic for a sticker), or null for an item without rarity, such as a key",
            examples: [CATALOG.rarity],
        }),
    })
    .nullable()
    .meta({
        description: "The item's picture and rarity from the catalog, null when the catalog doesn't know it",
        examples: [CATALOG],
    });

export const tradeRecordListItemSchema = tradeRecordSchemaIn(IN_ASKED_CURRENCY).extend({ catalog: catalogSchema });
