import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { DASHBOARD_TAG } from "./dashboard.tag";
import { UNKNOWN_CURRENCY } from "./trade-record.error-examples";
import { PERIOD_ERRORS } from "./dashboard.error-examples";
import { PROFIT_OVER_TIME_EXAMPLE } from "./dashboard.example";

export const profitOverTimeDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Chart the account's realized profit over a period",
    description: [
        "The realized profit of the credited trades, per bucket of local time in `timeZone`, in coin cents. Every bucket of the period is returned, the empty ones as 0, so the chart has no gaps.",
        "The bucket size follows the period's length: hours up to 2 days, days up to 92 days, months up to 731 days, years beyond.",
        "Ask for another `currency` (`USD`, `EUR` or `GBP`) to get every amount in its minor units (cents), converted at fixed rates and rounded half up, with the `currency` named in the answer. Without it, the amounts are coin cents and no `currency` is named.",
    ].join("\n\n"),
    tags: [DASHBOARD_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The profit per bucket and the bucket size",
            body,
            examples: { profitOverTime: { summary: "Three days of profit", value: PROFIT_OVER_TIME_EXAMPLE } },
        },
        HttpErrorResponseDocs.badQuery(...PERIOD_ERRORS, UNKNOWN_CURRENCY),
        HttpErrorResponseDocs.internalError(),
    ],
});
