import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { ACCOUNTS_TAG } from "./accounts.tag";
import { ACCOUNT_ID_NOT_DIGITS, UNKNOWN_ACCOUNT } from "./bidding-pause.error-examples";
import { BIDDING_PAUSED, BIDDING_RUNNING } from "./bidding-pause.example";

export const readBiddingPauseDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Read whether the bidding is paused",
    description:
        "Tells whether the account's bidding is paused and since when. `since` is null when it isn't paused. It is also null when the bot couldn't read the saved state at its start: it then stays paused until someone pauses or resumes it.",
    tags: [ACCOUNTS_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The state of the account's bidding",
            body,
            examples: {
                paused: { summary: "The bidding is paused", value: BIDDING_PAUSED },
                running: { summary: "The bot is bidding", value: BIDDING_RUNNING },
            },
        },
        HttpErrorResponseDocs.badQuery(ACCOUNT_ID_NOT_DIGITS),
        HttpErrorResponseDocs.notFound(UNKNOWN_ACCOUNT),
        HttpErrorResponseDocs.internalError(),
    ],
});
