import { BOT_API_FAILURE, botApiHttp } from "@/__mocks__/bot-api-failure.mock";

export const changePauseFailureMock = () =>
    botApiHttp.patch("/accounts/{accountId}/bidding", ({ response }) => response(500).json(BOT_API_FAILURE));
