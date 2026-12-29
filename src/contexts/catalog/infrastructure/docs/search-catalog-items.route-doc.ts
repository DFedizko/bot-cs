import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE } from "@/packages/building-blocks/pagination";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { SearchCatalogItemsResponse } from "../../application/search-catalog-items/search-catalog-items.response";
import { CATALOG_TAG } from "./catalog.tag";
import { CATALOG_ITEM_EXAMPLE } from "./catalog-item.example";
import {
    PAGE_NOT_WHOLE_NUMBER,
    PAGE_SIZE_NOT_WHOLE_NUMBER,
    PAGE_SIZE_TOO_BIG,
    PAGE_SIZE_TOO_SMALL,
    PAGE_TOO_SMALL,
} from "@/packages/infrastructure/http/docs/query-options.error-examples";
import { CATALOG_UNAVAILABLE, TEXT_MISSING, TEXT_TOO_SHORT } from "./catalog.error-examples";

const FOUND_ITEMS = [
    CATALOG_ITEM_EXAMPLE,
    {
        ...CATALOG_ITEM_EXAMPLE,
        marketHashName: "StatTrak™ AWP | Asiimov (Field-Tested)",
        stattrak: true,
    },
];

export const CATALOG_ITEMS_FOUND: SearchCatalogItemsResponse = {
    items: FOUND_ITEMS,
    page: FIRST_PAGE,
    pageSize: DEFAULT_PAGE_SIZE,
    total: FOUND_ITEMS.length,
};

export const searchCatalogItemsDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Search the catalog of CS2 items",
    description:
        "Finds the CS2 items whose market name holds every word of the text, ignoring case, bars and parentheses, with each item's picture and rarity, a page at a time. Names that start with the text come first, then the rest, each group alphabetical; the order is the same on every page, and `total` counts the matches on every page. The market name is the one a wanted item uses; a Doppler or Gamma Doppler has one for each phase, such as `★ Karambit | Doppler (Factory New) - Ruby`. The catalog loads when the bot starts; until it is loaded the route answers 503.",
    tags: [CATALOG_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "A page of the matching catalog items and how many match",
            body,
            examples: { asiimov: { summary: "Searching for an AWP Asiimov", value: CATALOG_ITEMS_FOUND } },
        },
        HttpErrorResponseDocs.badQuery(
            TEXT_MISSING,
            TEXT_TOO_SHORT,
            PAGE_NOT_WHOLE_NUMBER,
            PAGE_TOO_SMALL,
            PAGE_SIZE_NOT_WHOLE_NUMBER,
            PAGE_SIZE_TOO_SMALL,
            PAGE_SIZE_TOO_BIG,
        ),
        HttpErrorResponseDocs.serviceUnavailable(CATALOG_UNAVAILABLE),
        HttpErrorResponseDocs.internalError(),
    ],
});
