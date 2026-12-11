import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import { TRADE_RECORDS_TAG } from "./trade-records.tag";
import {
    COST_NOT_WHOLE_CENTS,
    EDIT_CONFLICT,
    INVALID_TRADE_RECORD_ID,
    NEGATIVE_COST,
    TRADE_RECORD_NOT_FOUND,
} from "./trade-record.error-examples";

export const setTradeRecordCostDoc: HttpRouteDoc = {
    summary: "Set a trade's cost",
    description:
        "Sets what the item of a trade cost, in coin cents, when the bot doesn't know it (a trade first seen when listed) or got it wrong. The record keeps the change as an event, and recomputes its profit and returns. An edit that races another write to the record is retried; it answers 409 only when the other writes keep winning.",
    tags: [TRADE_RECORDS_TAG],
    responses: [
        { status: HttpStatus.OK, description: "The cost was set" },
        HttpErrorResponseDocs.badRequest(INVALID_TRADE_RECORD_ID, COST_NOT_WHOLE_CENTS),
        HttpErrorResponseDocs.notFound(TRADE_RECORD_NOT_FOUND),
        HttpErrorResponseDocs.conflict(EDIT_CONFLICT),
        HttpErrorResponseDocs.unprocessable(NEGATIVE_COST),
        HttpErrorResponseDocs.internalError(),
    ],
};
