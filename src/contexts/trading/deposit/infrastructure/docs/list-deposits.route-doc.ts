import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { PAGE_SIZE_TOO_BIG, PAGE_TOO_SMALL } from "@/packages/infrastructure/http/docs/query-options.error-examples";
import { DEPOSITS_TAG } from "./deposits.tag";
import { DEPOSITS_PAGE_EXAMPLE } from "./deposit.example";
import { CSG_UNAVAILABLE, UNKNOWN_ACCOUNT } from "./deposit.error-examples";

export const listDepositsDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "List the active deposits",
    description:
        "Lists, a page at a time, the account's deposits CSGOEmpire still shows as active, as CSGOEmpire reports them now. A deposit with status 3 is sold: the bot sends the item before its deadline.",
    tags: [DEPOSITS_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "A page of active deposits",
            body,
            examples: { deposits: { summary: "A sold deposit waiting for its item", value: DEPOSITS_PAGE_EXAMPLE } },
        },
        HttpErrorResponseDocs.badQuery(PAGE_TOO_SMALL, PAGE_SIZE_TOO_BIG),
        HttpErrorResponseDocs.notFound(UNKNOWN_ACCOUNT),
        HttpErrorResponseDocs.serviceUnavailable(CSG_UNAVAILABLE),
        HttpErrorResponseDocs.internalError(),
    ],
});
