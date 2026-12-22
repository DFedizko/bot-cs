import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import {
    PAGE_NOT_WHOLE_NUMBER,
    PAGE_SIZE_TOO_BIG,
    PAGE_TOO_SMALL,
    INVALID_SORT_ORDER,
    unknownSortField,
} from "@/packages/infrastructure/http/docs/query-options.error-examples";
import { WANTED_ITEMS_SORT_FIELDS } from "../../application/list-wanted-items/list-wanted-items.query";
import { WANTED_ITEMS_TAG } from "./wanted-items.tag";
import {
    BLANK_TEXT_FILTER,
    ENABLED_FILTER_NOT_BOOLEAN,
    INVALID_ACCOUNT_ID,
    TOO_MANY_NAMES,
} from "./wanted-item.error-examples";
import { UNKNOWN_CURRENCY } from "./currency.error-examples";
import { WANTED_ITEMS_PAGE } from "./wanted-items-page.example";

export const listWantedItemsDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "List the wanted items",
    description: [
        "Lists the items the account wants, a page at a time, with each one's max for, enabled state, the time it was added and what the catalog knows of it (its type, picture and rarity, plus the weapon, skin, wear, StatTrak™ and souvenir of a skin), or null when the catalog doesn't know it.",
        "Filter by enabled state, by a text the name must hold (`q`, matched like the catalog search) or by exact market names (`names`, repeated once per name: which of these does the account want?). The filters combine. `total` counts the matches; `counts` counts every item of the account, whatever the filters and the page.",
        "Sort with `sort` (the field) and `order` (`asc` lowest first, `desc` highest first). The default is `sort=addedAt&order=desc`, newest first. `name` sorts alphabetically. `max` ranks the percentage maxes below the fixed values, each from lowest to highest. `rarity` follows the official order from Consumer Grade to Contraband, each rarity of other items (Base Grade, High Grade, Remarkable, Exotic for stickers; Distinguished to Master for agents) ranking with the skin rarities of its tier, and items without catalog details or rarity rank lowest. `desc` reverses the whole order. Items that tie stay newest first.",
        "Ask for another `currency` (`USD`, `EUR` or `GBP`) to get each fixed max value in its minor units (cents), converted at fixed rates and rounded half up, with the `currency` named at the top. Without it, the values are coin cents and no `currency` is named.",
        "An account that wants nothing, or that the bot doesn't know, gets an empty page.",
    ].join("\n\n"),
    tags: [WANTED_ITEMS_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "A page of the account's wanted items, how many match and how many the account has in all",
            body,
            examples: {
                wantedItems: {
                    summary: "The first page of an account that wants 47 items, 41 of them enabled",
                    value: WANTED_ITEMS_PAGE,
                },
            },
        },
        HttpErrorResponseDocs.badQuery(
            INVALID_ACCOUNT_ID,
            PAGE_NOT_WHOLE_NUMBER,
            PAGE_TOO_SMALL,
            PAGE_SIZE_TOO_BIG,
            unknownSortField(WANTED_ITEMS_SORT_FIELDS),
            INVALID_SORT_ORDER,
            ENABLED_FILTER_NOT_BOOLEAN,
            BLANK_TEXT_FILTER,
            TOO_MANY_NAMES,
            UNKNOWN_CURRENCY,
        ),
        HttpErrorResponseDocs.internalError(),
    ],
});
