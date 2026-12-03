import z from "zod";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import type { ListCatalogItemWearsInput } from "../../infrastructure/controllers/list-catalog-item-wears.http-controller";
import { CATALOG_ITEM_EXAMPLE } from "../../infrastructure/docs/catalog-item.example";

const MIN_MARKET_HASH_NAME_LENGTH = 1;
const MARKET_HASH_NAME_DESCRIPTION =
    "The market name of one wear of the item, as the catalog search gives it; the other wears of the same skin are listed with it";

const marketHashNameField = z
    .string()
    .meta({ description: MARKET_HASH_NAME_DESCRIPTION, examples: [CATALOG_ITEM_EXAMPLE.marketHashName] })
    .trim()
    .min(MIN_MARKET_HASH_NAME_LENGTH)
    .max(MarketHashName.MAX_LENGTH);

export const itemWearsSchema = z.object({
    marketHashName: marketHashNameField,
}) satisfies z.ZodType<ListCatalogItemWearsInput>;
