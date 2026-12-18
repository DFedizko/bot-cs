import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { TRADE_RECORD_RETURNS } from "../../application/trade-record-returns";
import { TradeRecordCurrency } from "../../application/list-trade-records/trade-record-currency";
import { TRADE_RECORD_ID_EXAMPLE } from "./trade-record.example";

const VALIDATION_ERROR = "VALIDATION_ERROR";
const STATUS_OPTIONS = Object.values(TradeRecordStatus)
    .map((status) => `"${status}"`)
    .join("|");
const CURRENCY_OPTIONS = Object.values(TradeRecordCurrency)
    .map((currency) => `"${currency}"`)
    .join("|");
const RETURN_NAME = `(${TRADE_RECORD_RETURNS.join("|")})`;

export const TRADE_RECORD_NOT_FOUND = {
    summary: "No trade record has the id",
    value: { code: "TRADE_RECORD_NOT_FOUND", message: `No trade record has id ${TRADE_RECORD_ID_EXAMPLE} yet` },
};

export const EDIT_CONFLICT = {
    summary: "Other writes to the record kept winning the race",
    value: {
        code: "CONCURRENCY_CONFLICT",
        message: `Stream "${TRADE_RECORD_ID_EXAMPLE}" is no longer at version 8`,
    },
};

export const NEGATIVE_COST = {
    summary: "The cost is below zero",
    value: { code: "NEGATIVE_CENTS", message: "The purchase cost of a trade can't be -1 coin cents" },
};

export const INVALID_TRADE_RECORD_ID = {
    summary: "The id is not a trade record id",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: tradeRecordId",
        fields: [{ path: "tradeRecordId", message: "Invalid UUID" }],
    },
};

export const COST_NOT_WHOLE_CENTS = {
    summary: "The cost is not whole coin cents",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: purchaseCents",
        fields: [{ path: "purchaseCents", message: "Invalid input: expected int, received number" }],
    },
};

export const NOTES_MISSING = {
    summary: "The notes are missing",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: notes",
        fields: [{ path: "notes", message: "Invalid input: expected string, received undefined" }],
    },
};

export const UNKNOWN_STATUS = {
    summary: "The status is not one a trade record can have",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: status",
        fields: [{ path: "status", message: `Invalid option: expected one of ${STATUS_OPTIONS}` }],
    },
};

export const UNKNOWN_RETURN = {
    summary: "The include names a return the route doesn't offer",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: include",
        fields: [
            { path: "include", message: `Invalid string: must match pattern /^${RETURN_NAME}(,${RETURN_NAME})*$/` },
        ],
    },
};

export const EMPTY_SEARCH = {
    summary: "The search text is empty",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: search",
        fields: [{ path: "search", message: "Too small: expected string to have >=1 characters" }],
    },
};

export const UNKNOWN_CURRENCY = {
    summary: "The currency is not one the bot shows",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: currency",
        fields: [{ path: "currency", message: `Invalid option: expected one of ${CURRENCY_OPTIONS}` }],
    },
};
