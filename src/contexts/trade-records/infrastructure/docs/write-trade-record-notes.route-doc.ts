import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorResponseDocs } from "@/packages/infrastructure/http/docs/http-error.response-docs";
import { TRADE_RECORDS_TAG } from "./trade-records.tag";
import {
    EDIT_CONFLICT,
    INVALID_TRADE_RECORD_ID,
    NOTES_MISSING,
    TRADE_RECORD_NOT_FOUND,
} from "./trade-record.error-examples";

export const writeTradeRecordNotesDoc: HttpRouteDoc = {
    summary: "Write a trade's notes",
    description:
        "Writes free notes on a trade record, replacing the earlier ones. The record keeps each change as an event. An edit that races another write to the record is retried; it answers 409 only when the other writes keep winning.",
    tags: [TRADE_RECORDS_TAG],
    responses: [
        { status: HttpStatus.OK, description: "The notes were written" },
        HttpErrorResponseDocs.badRequest(INVALID_TRADE_RECORD_ID, NOTES_MISSING),
        HttpErrorResponseDocs.notFound(TRADE_RECORD_NOT_FOUND),
        HttpErrorResponseDocs.conflict(EDIT_CONFLICT),
        HttpErrorResponseDocs.internalError(),
    ],
};
