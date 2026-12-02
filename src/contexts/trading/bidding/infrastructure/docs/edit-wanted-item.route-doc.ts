import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import { WANTED_ITEMS_TAG } from "./wanted-items.tag";
import {
    BLANK_NAME,
    EMPTY_CHANGES,
    INVALID_ACCOUNT_ID,
    INVALID_MAX_PERCENTAGE,
    NAME_TOO_LONG,
    NON_POSITIVE_MAX_VALUE,
    NOT_WANTED,
} from "./wanted-item.error-examples";
import { UNKNOWN_MAX_CURRENCY } from "./currency.error-examples";

export const editWantedItemDoc: HttpRouteDoc = {
    summary: "Edit a wanted item",
    description:
        "Changes the max for of an item the account wants; an edit without a max for is refused. The new max for replaces the old one, so it can switch between a percentage over the recommended price and a fixed value. A fixed value is in coin cents, or in the minor units (cents) of its `currency` (`USD`, `EUR` or `GBP`), which the bot converts to coin cents at fixed rates before storing it.",
    tags: [WANTED_ITEMS_TAG],
    responses: [
        { status: HttpStatus.OK, description: "The wanted item was changed" },
        HttpErrorResponseDocs.badRequest(INVALID_ACCOUNT_ID, UNKNOWN_MAX_CURRENCY),
        HttpErrorResponseDocs.notFound(NOT_WANTED),
        HttpErrorResponseDocs.unprocessable(
            EMPTY_CHANGES,
            INVALID_MAX_PERCENTAGE,
            NON_POSITIVE_MAX_VALUE,
            BLANK_NAME,
            NAME_TOO_LONG,
        ),
        HttpErrorResponseDocs.internalError(),
    ],
};
