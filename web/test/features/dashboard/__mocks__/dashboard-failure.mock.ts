import { BOT_API_FAILURE, botApiHttp } from "@/__mocks__/bot-api-failure.mock";

const ACCOUNT_BALANCE_UNKNOWN = {
    code: "ACCOUNT_BALANCE_UNKNOWN",
    message: "The balance of the account 9000003 is not known yet",
};

export const tradesSummaryFailureMock = () =>
    botApiHttp.get("/accounts/{accountId}/trade-records/summary", ({ response }) =>
        response(500).json(BOT_API_FAILURE),
    );

export const profitOverTimeFailureMock = () =>
    botApiHttp.get("/accounts/{accountId}/trade-records/profit-over-time", ({ response }) =>
        response(500).json(BOT_API_FAILURE),
    );

export const balanceUnknownMock = () =>
    botApiHttp.get("/accounts/{accountId}/trade-records/capital-forecast", ({ response }) =>
        response(404).json(ACCOUNT_BALANCE_UNKNOWN),
    );
