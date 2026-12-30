import { BOT_API_FAILURE, botApiHttp } from "@/__mocks__/bot-api-failure.mock";

export const readPauseFailureMock = (onRead: () => void = () => undefined) =>
    botApiHttp.get("/accounts/{accountId}/bidding", ({ response }) => {
        onRead();
        return response(500).json(BOT_API_FAILURE);
    });
