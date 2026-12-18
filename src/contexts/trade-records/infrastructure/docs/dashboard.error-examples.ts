import { FORECAST_MONTHS } from "../../application/forecast-capital/forecast-capital.query";
import { DASHBOARD_PERIOD_EXAMPLE } from "./dashboard.example";

const VALIDATION_ERROR = "VALIDATION_ERROR";
const MONTH_OPTIONS = FORECAST_MONTHS.map((months) => `"${months}"`).join("|");

const invalid = (path: string, message: string) => ({
    code: VALIDATION_ERROR,
    message: `Invalid input: ${path}`,
    fields: [{ path, message }],
});

export const ACCOUNT_ID_NOT_DIGITS = {
    summary: "The account id is not in plain digits",
    value: invalid("accountId", "Invalid string: must match pattern /^\\d+$/"),
};

export const DATE_NOT_ISO = {
    summary: "A date is not an ISO 8601 instant",
    value: invalid("from", "Invalid ISO datetime"),
};

export const FROM_AFTER_TO = {
    summary: "The period starts after it ends",
    value: invalid("from", "The period starts after it ends: from must not be after to"),
};

export const TO_IN_FUTURE = {
    summary: "The period ends in the future",
    value: invalid("to", "The period can't end in the future"),
};

export const UNKNOWN_TIME_ZONE = {
    summary: "The time zone is not an IANA name",
    value: invalid("timeZone", "Invalid time zone: expected an IANA name, such as America/Sao_Paulo"),
};

export const MONTHS_NOT_OFFERED = {
    summary: "The number of months is not one the forecast offers",
    value: invalid("months", `Invalid option: expected one of ${MONTH_OPTIONS}`),
};

export const ACCOUNT_BALANCE_UNKNOWN = {
    summary: "Bidding doesn't know the account's balance",
    value: {
        code: "ACCOUNT_BALANCE_UNKNOWN",
        message: `The balance of the account ${DASHBOARD_PERIOD_EXAMPLE.accountId} is not known yet`,
    },
};

export const PERIOD_ERRORS = [ACCOUNT_ID_NOT_DIGITS, DATE_NOT_ISO, FROM_AFTER_TO, TO_IN_FUTURE, UNKNOWN_TIME_ZONE];
