import z from "zod";
import { queryOptionsSchema } from "@/packages/external/validation/query-options.schema";
import { SearchCatalogItemsQuery } from "../../application/search-catalog-items/search-catalog-items.query";
import type { SearchCatalogItemsInput } from "../../infrastructure/controllers/search-catalog-items.http-controller";
import { SEARCH_TEXT_EXAMPLE } from "../../infrastructure/docs/catalog-item.example";

const TEXT_DESCRIPTION = `The text to search: every word must appear in the market name, case-insensitive (at least ${SearchCatalogItemsQuery.MIN_TEXT_LENGTH} characters)`;

const textField = z
    .string()
    .meta({ description: TEXT_DESCRIPTION, examples: [SEARCH_TEXT_EXAMPLE] })
    .trim()
    .min(SearchCatalogItemsQuery.MIN_TEXT_LENGTH);

export const searchCatalogItemsSchema = queryOptionsSchema({
    q: textField,
}) satisfies z.ZodType<SearchCatalogItemsInput>;
