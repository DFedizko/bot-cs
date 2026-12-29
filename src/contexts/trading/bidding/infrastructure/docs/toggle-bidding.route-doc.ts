import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { ACCOUNTS_TAG } from "./accounts.tag";
import { PAUSED_NOT_BOOLEAN, UNKNOWN_ACCOUNT } from "./bidding-pause.error-examples";

export const toggleBiddingDoc: HttpRouteDoc = {
    summary: "Pause or resume the bidding",
    description:
        "While an account's bidding is paused, the bot ignores every new item for it. Everything already started goes on to its end: the auctions it joined (counter bids included), the bids and purchases on their way, and every delivery and sale. The pause survives a restart. Resuming looks only at the items listed from then on. Asking for the state it already has changes nothing.",
    tags: [ACCOUNTS_TAG],
    responses: [
        { status: HttpStatus.OK, description: "The bidding was paused or resumed" },
        HttpErrorResponseDocs.badRequest(PAUSED_NOT_BOOLEAN),
        HttpErrorResponseDocs.notFound(UNKNOWN_ACCOUNT),
        HttpErrorResponseDocs.internalError(),
    ],
};
