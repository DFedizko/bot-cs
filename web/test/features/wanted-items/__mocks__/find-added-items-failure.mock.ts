import { BOT_API_FAILURE, botApiHttp } from "@/__mocks__/bot-api-failure.mock";

export const findAddedItemsFailureMock = () =>
    botApiHttp.get("/accounts/{accountId}/wanted-items", ({ query, response }) =>
        query.getAll("names").length > 0 ? response(500).json(BOT_API_FAILURE) : undefined,
    );
