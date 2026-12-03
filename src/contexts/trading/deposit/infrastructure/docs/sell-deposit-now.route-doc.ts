import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import { DEPOSITS_TAG } from "./deposits.tag";
import { CSG_REFUSED, CSG_UNAVAILABLE, UNKNOWN_ACCOUNT } from "./deposit.error-examples";

export const sellDepositNowDoc: HttpRouteDoc = {
    summary: "Sell an auction now",
    description:
        "Ends an auction that has at least one bid, selling the item to the highest bidder. The bot then sends the item before the trade's deadline. In development nothing is sent to CSGOEmpire: the bot only logs what it would do.",
    tags: [DEPOSITS_TAG],
    responses: [
        { status: HttpStatus.OK, description: "The item was sold to the highest bidder" },
        HttpErrorResponseDocs.badRequest(),
        HttpErrorResponseDocs.notFound(UNKNOWN_ACCOUNT),
        HttpErrorResponseDocs.unprocessable(CSG_REFUSED),
        HttpErrorResponseDocs.serviceUnavailable(CSG_UNAVAILABLE),
        HttpErrorResponseDocs.internalError(),
    ],
};
