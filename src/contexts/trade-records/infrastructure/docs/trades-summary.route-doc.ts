import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { DASHBOARD_TAG } from "./dashboard.tag";
import { UNKNOWN_CURRENCY } from "./trade-record.error-examples";
import { PERIOD_ERRORS } from "./dashboard.error-examples";
import { TRADES_SUMMARY_EXAMPLE } from "./dashboard.example";

export const tradesSummaryDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Summarize the account's trades in a period",
    description: [
        "The top cards of the dashboard, in coin cents. A trade counts in the period `from`–`to` (both included) by its credit date, so only credited trades count: the realized profit, money that really arrived.",
        "The average return is the overall return, total profit over total cost, not a mean of each trade's return. The average cycle time is weighted by cost, and the average daily return compounds the return of the trades with a known cycle time over that cycle time.",
        "A trade with an unknown cost counts in `creditedTrades` and `tradesWithoutCost`, but in no amount or average.",
        "`openTradesCostCents` is the money the open trades hold now (neither credited nor cancelled, disputed or reversed); it ignores the period.",
        "Ask for another `currency` (`USD`, `EUR` or `GBP`) to get every amount in its minor units (cents), converted at fixed rates and rounded half up, with the `currency` named in the answer. Without it, the amounts are coin cents and no `currency` is named.",
    ].join("\n\n"),
    tags: [DASHBOARD_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The summary of the period",
            body,
            examples: { summary: { summary: "A month of trades", value: TRADES_SUMMARY_EXAMPLE } },
        },
        HttpErrorResponseDocs.badQuery(...PERIOD_ERRORS, UNKNOWN_CURRENCY),
        HttpErrorResponseDocs.internalError(),
    ],
});
