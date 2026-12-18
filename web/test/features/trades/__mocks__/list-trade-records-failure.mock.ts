import { BOT_API_FAILURE, botApiHttp } from "@/__mocks__/bot-api-failure.mock";

export const listTradeRecordsFailureMock = () =>
    botApiHttp.get("/trade-records", ({ response }) => response(500).json(BOT_API_FAILURE));
