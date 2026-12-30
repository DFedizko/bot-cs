import { WANTED_ITEM_EXAMPLE } from "./wanted-item.example";

export const UNKNOWN_ACCOUNT = {
    summary: "The bot doesn't trade for the account, or didn't synchronize it yet",
    value: { code: "ACCOUNT_NOT_FOUND", message: `Account not found by the id "${WANTED_ITEM_EXAMPLE.accountId}"` },
};

export const PAUSED_NOT_BOOLEAN = {
    summary: "Paused is not a boolean",
    value: {
        code: "VALIDATION_ERROR",
        message: "Invalid input: paused",
        fields: [{ path: "paused", message: "Invalid input: expected boolean, received string" }],
    },
};

export const ACCOUNT_ID_NOT_DIGITS = {
    summary: "The account id is not in plain digits",
    value: {
        code: "VALIDATION_ERROR",
        message: "Invalid input: accountId",
        fields: [{ path: "accountId", message: "Invalid string: must match pattern /^\\d+$/" }],
    },
};
