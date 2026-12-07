import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import { DEPOSITS_TAG } from "./deposits.tag";
import { CSG_REFUSED, CSG_UNAVAILABLE, NON_POSITIVE_PRICE, UNKNOWN_ACCOUNT } from "./deposit.error-examples";

export const updateDepositPriceDoc: HttpRouteDoc = {
    summary: "Change the price of a deposit",
    description:
        "Sets a new price, in coin cents, on a deposit CSGOEmpire still lists. CSGOEmpire refuses it once the deposit is sold or in an auction with bids. In development nothing is sent to CSGOEmpire: the bot only logs what it would do.",
    tags: [DEPOSITS_TAG],
    responses: [
        { status: HttpStatus.OK, description: "The price was changed" },
        HttpErrorResponseDocs.badRequest(NON_POSITIVE_PRICE),
        HttpErrorResponseDocs.notFound(UNKNOWN_ACCOUNT),
        HttpErrorResponseDocs.unprocessable(CSG_REFUSED),
        HttpErrorResponseDocs.serviceUnavailable(CSG_UNAVAILABLE),
        HttpErrorResponseDocs.internalError(),
    ],
};
