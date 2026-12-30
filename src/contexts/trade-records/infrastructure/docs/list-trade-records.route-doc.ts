import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import {
    INVALID_SORT_ORDER,
    PAGE_NOT_WHOLE_NUMBER,
    PAGE_SIZE_TOO_BIG,
    PAGE_TOO_SMALL,
    unknownSortField,
} from "@/packages/infrastructure/http/docs/query-options.error-examples";
import { TRADE_RECORDS_SORT_FIELDS } from "../../application/list-trade-records/list-trade-records.query";
import { TRADE_RECORDS_TAG } from "./trade-records.tag";
import { EMPTY_SEARCH, UNKNOWN_CURRENCY, UNKNOWN_RETURN, UNKNOWN_STATUS } from "./trade-record.error-examples";
import { TRADE_RECORDS_PAGE } from "./trade-records-page.example";

export const listTradeRecordsDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "List the trade records",
    description: [
        "Lists every trade the bot recorded, from the purchase to the credit, a page at a time, with its amounts in coin cents, its times, its metrics (profit, return in basis points, cycle time) and `aboveReferenceBps`, the percentage above the reference price (CSGOEmpire's recommended price) that CSGOEmpire reported at the purchase. That percentage arrives with the first reconciliation (every 10 minutes) after CSGOEmpire's history shows the purchase as made, without waiting for its reversal window to end. It is null when CSGOEmpire reported none, as for some fixed-price purchases, and may stay null for trades recorded before the field existed.",
        "Each trade also shows what makes its item special, as CSGOEmpire sent it at the purchase: `fadePercentage`, `bluePercentage`, `phase` (of a Doppler or a Gamma Doppler), `stickers` and `charms`. They are null when unknown, when the item is plain, and for trades recorded before the fields existed.",
        "`patternNumber` and `paintIndex` (the id of the skin) come from Steam, read when the item arrives or, if Steam doesn't show them yet, once when its trade lock ends. They are null until then, when Steam doesn't show them, and for older trades. `wearFloat` is the best float known: the rounded one CSGOEmpire sent, replaced by the exact one when that reading brings it.",
        "`rarePatterns` names the rare patterns of that number on that skin, the best first, such as `Fire & Ice 2nd Max`. The lists are the collectors' opinion and are read when you ask, so a name may change. It is empty when no list names the item or its number is unknown, never a proof that the item isn't rare.",
        "Filter by `status`, `accountId`, `marketHashName` (exact), `search` (a part of the market name, case-insensitive) and `origin`.",
        "Sort with `sort` (`boughtAt`, `soldAt`, `aboveReference`, `return` or `dailyReturn`) and `order`. The default is `sort=boughtAt&order=desc`, newest first. Trades without a value for the sort field come last, whatever the order; ties stay newest first.",
        "Ask for another `currency` (`USD`, `EUR` or `GBP`) to get every amount in its minor units (cents), converted at fixed rates and rounded half up, with the `currency` named at the top. Without it, the amounts are coin cents and no `currency` is named.",
        "Add `include=dailyReturn,annualizedReturn` to get each trade's daily return and its annualized return, both in parts per million. The annualized return is compounded from the stored daily return. They are null until a trade is credited.",
    ].join("\n\n"),
    tags: [TRADE_RECORDS_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "A page of trade records and how many match",
            body,
            examples: { tradeRecords: { summary: "One credited trade, with its returns", value: TRADE_RECORDS_PAGE } },
        },
        HttpErrorResponseDocs.badQuery(
            PAGE_NOT_WHOLE_NUMBER,
            PAGE_TOO_SMALL,
            PAGE_SIZE_TOO_BIG,
            unknownSortField(TRADE_RECORDS_SORT_FIELDS),
            INVALID_SORT_ORDER,
            UNKNOWN_STATUS,
            EMPTY_SEARCH,
            UNKNOWN_RETURN,
            UNKNOWN_CURRENCY,
        ),
        HttpErrorResponseDocs.internalError(),
    ],
});
