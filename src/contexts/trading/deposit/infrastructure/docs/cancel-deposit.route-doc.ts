import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import { DEPOSITS_TAG } from "./deposits.tag";
import { CSG_REFUSED, CSG_UNAVAILABLE, UNKNOWN_ACCOUNT } from "./deposit.error-examples";

export const cancelDepositDoc: HttpRouteDoc = {
    summary: "Cancel a deposit",
    description:
        "Takes a listed item off CSGOEmpire. CSGOEmpire refuses it once an auction has a bid or the item is sold. In development nothing is sent to CSGOEmpire: the bot only logs what it would do.",
    tags: [DEPOSITS_TAG],
    responses: [
        { status: HttpStatus.OK, description: "The deposit was cancelled" },
        HttpErrorResponseDocs.badRequest(),
        HttpErrorResponseDocs.notFound(UNKNOWN_ACCOUNT),
        HttpErrorResponseDocs.unprocessable(CSG_REFUSED),
        HttpErrorResponseDocs.serviceUnavailable(CSG_UNAVAILABLE),
        HttpErrorResponseDocs.internalError(),
    ],
};
