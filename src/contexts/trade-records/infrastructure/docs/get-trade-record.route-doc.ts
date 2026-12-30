import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { TRADE_RECORDS_TAG } from "./trade-records.tag";
import { INVALID_TRADE_RECORD_ID, TRADE_RECORD_NOT_FOUND } from "./trade-record.error-examples";
import {
    CREDITED_STEP_EXAMPLE,
    DESCRIBED_STEP_EXAMPLE,
    OPENED_STEP_EXAMPLE,
    TRADE_RECORD_EXAMPLE,
} from "./trade-record.example";

export const getTradeRecordDoc = (body: Validator<unknown>): HttpRouteDoc => ({
    summary: "Show a trade record and its timeline",
    description:
        "Shows one trade record, with what makes its item special (fade, blue, stickers, charms and Doppler phase), its pattern number and paint index as Steam showed them (`patternNumber` and `paintIndex`, null when unknown), the names collectors give a rare pattern number (`rarePatterns`, their opinion), its best float known (`wearFloat`: the exact one from Steam, else the rounded one CSGOEmpire sent), its daily and annualized returns, and its timeline: every event of its stream, in the order the bot recorded them, with when it happened, when the bot recorded it and the fact that recorded it.",
    tags: [TRADE_RECORDS_TAG],
    responses: [
        {
            status: HttpStatus.OK,
            description: "The trade record and its timeline",
            body,
            examples: {
                tradeRecord: {
                    summary: "A credited trade bought by hand",
                    value: {
                        record: TRADE_RECORD_EXAMPLE,
                        timeline: [OPENED_STEP_EXAMPLE, DESCRIBED_STEP_EXAMPLE, CREDITED_STEP_EXAMPLE],
                    },
                },
            },
        },
        HttpErrorResponseDocs.badQuery(INVALID_TRADE_RECORD_ID),
        HttpErrorResponseDocs.notFound(TRADE_RECORD_NOT_FOUND),
        HttpErrorResponseDocs.internalError(),
    ],
});
