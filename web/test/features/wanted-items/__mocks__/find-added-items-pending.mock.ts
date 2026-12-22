import { delay } from "msw";
import { BOT_API_FAILURE, botApiHttp } from "@/__mocks__/bot-api-failure.mock";

export const findAddedItemsPendingMock = () =>
    botApiHttp.get("/accounts/{accountId}/wanted-items", async ({ query, response }) => {
        if (query.getAll("names").length === 0) return undefined;
        await delay("infinite");
        return response(500).json(BOT_API_FAILURE);
    });
