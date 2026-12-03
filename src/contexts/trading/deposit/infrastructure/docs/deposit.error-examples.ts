import { DEPOSIT_EXAMPLE } from "./deposit.example";

const { accountId, depositId } = DEPOSIT_EXAMPLE;
const VALIDATION_ERROR = "VALIDATION_ERROR";

export const UNKNOWN_ACCOUNT = {
    summary: "The bot doesn't sell for the account",
    value: { code: "UNKNOWN_ACCOUNT", message: `The bot doesn't sell for the account ${accountId}` },
};

export const CSG_REFUSED = {
    summary: "CSGOEmpire refused the action",
    value: { code: "CSG_REFUSED", message: `CSGOEmpire refused to cancel deposit ${depositId}: {}` },
};

export const CSG_UNAVAILABLE = {
    summary: "CSGOEmpire is unavailable or rate limits the bot",
    value: {
        code: "CSG_UNAVAILABLE",
        message: "CSGOEmpire couldn't list the active deposits right now, try again later: Too Many Requests",
    },
};

export const NO_ITEMS = {
    summary: "No item to deposit",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: items",
        fields: [{ path: "items", message: "Too small: expected array to have >=1 items" }],
    },
};

export const NON_POSITIVE_PRICE = {
    summary: "The price is not above zero",
    value: {
        code: VALIDATION_ERROR,
        message: "Invalid input: coinValue",
        fields: [{ path: "coinValue", message: "Too small: expected number to be >0" }],
    },
};
