import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import { DEPOSITS_TAG } from "./deposits.tag";
import { CSG_REFUSED, CSG_UNAVAILABLE, NO_ITEMS, NON_POSITIVE_PRICE, UNKNOWN_ACCOUNT } from "./deposit.error-examples";

export const depositItemsDoc: HttpRouteDoc = {
    summary: "Deposit items at a price",
    description:
        "Lists up to 20 inventory items on CSGOEmpire, each at its own price in coin cents. An item priced at most 6% over the recommended price goes to a 3-minute auction; above that it is a market listing. Once listed, the bot follows the deposit until it is sold and credited. In development nothing is sent to CSGOEmpire: the bot only logs what it would do.",
    tags: [DEPOSITS_TAG],
    responses: [
        { status: HttpStatus.OK, description: "The items were deposited" },
        HttpErrorResponseDocs.badRequest(NO_ITEMS, NON_POSITIVE_PRICE),
        HttpErrorResponseDocs.notFound(UNKNOWN_ACCOUNT),
        HttpErrorResponseDocs.unprocessable(CSG_REFUSED),
        HttpErrorResponseDocs.serviceUnavailable(CSG_UNAVAILABLE),
        HttpErrorResponseDocs.internalError(),
    ],
};
