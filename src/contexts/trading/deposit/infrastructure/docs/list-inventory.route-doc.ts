import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { PAGE_SIZE_TOO_BIG, PAGE_TOO_SMALL } from "@/packages/infrastructure/http/docs/query-options.error-examples";
import { DEPOSITS_TAG } from "./deposits.tag";
import { INVENTORY_PAGE_EXAMPLE } from "./deposit.example";
import { CSG_UNAVAILABLE, UNKNOWN_ACCOUNT } from "./deposit.error-examples";

export const listInventoryDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "List the items the account can deposit",
    description:
        "Reads the account's CSGOEmpire inventory and lists, a page at a time, only the items it can deposit now: tradable, without trade lock, and not already in a deposit. Use an item's itemId to deposit it.",
    tags: [DEPOSITS_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "A page of depositable items",
            body,
            examples: { inventory: { summary: "One depositable item", value: INVENTORY_PAGE_EXAMPLE } },
        },
        HttpErrorResponseDocs.badQuery(PAGE_TOO_SMALL, PAGE_SIZE_TOO_BIG),
        HttpErrorResponseDocs.notFound(UNKNOWN_ACCOUNT),
        HttpErrorResponseDocs.serviceUnavailable(CSG_UNAVAILABLE),
        HttpErrorResponseDocs.internalError(),
    ],
});
