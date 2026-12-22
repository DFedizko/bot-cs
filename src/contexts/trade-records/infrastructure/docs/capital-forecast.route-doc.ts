import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { DASHBOARD_TAG } from "./dashboard.tag";
import { UNKNOWN_CURRENCY } from "./trade-record.error-examples";
import { ACCOUNT_BALANCE_UNKNOWN, MONTHS_NOT_OFFERED, PERIOD_ERRORS } from "./dashboard.error-examples";
import { CAPITAL_FORECAST_EXAMPLE, NO_FORECAST_EXAMPLE } from "./dashboard.example";

export const capitalForecastDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Forecast the account's capital",
    description: [
        "Compounds the account's capital month by month from the period's average daily return, in coin cents.",
        "The starting capital is the account's free CSGOEmpire balance (its total less the money reserved for pending withdrawals, which the open trades already hold, so nothing is counted twice, and for leading bids, which are left out until the auction is won) plus the cost of its open trades. The monthly growth is `(1 + daily return)^(365/12) − 1`, so both the return and the time to sell drive it, and each bar holds `starting capital × (1 + monthly growth)^n` for the next `months` months (3, 6, 12 or 24; 12 by default).",
        "Without a credited trade with a known cost in the period, or without a cycle time, it returns the starting capital, no bars and the `gap` that says why. It never invents a rate.",
        "Ask for another `currency` (`USD`, `EUR` or `GBP`) to get every amount in its minor units (cents), converted at fixed rates and rounded half up, with the `currency` named in the answer. Without it, the amounts are coin cents and no `currency` is named.",
    ].join("\n\n"),
    tags: [DASHBOARD_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The forecast, or the starting capital and why there is none",
            body,
            examples: {
                forecast: { summary: "Two months at 1% a day", value: CAPITAL_FORECAST_EXAMPLE },
                noForecast: { summary: "No credited trade with a known cost", value: NO_FORECAST_EXAMPLE },
            },
        },
        HttpErrorResponseDocs.badQuery(...PERIOD_ERRORS, UNKNOWN_CURRENCY, MONTHS_NOT_OFFERED),
        HttpErrorResponseDocs.notFound(ACCOUNT_BALANCE_UNKNOWN),
        HttpErrorResponseDocs.internalError(),
    ],
});
