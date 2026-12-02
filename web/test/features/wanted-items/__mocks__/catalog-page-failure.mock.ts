import { BOT_API_FAILURE, botApiHttp } from "@/__mocks__/bot-api-failure.mock";

export const catalogPageFailureMock = (failingPage: string) => {
    const state = { failed: false };
    return botApiHttp.get("/catalog/items", ({ query, response }) => {
        if (state.failed || query.get("page") !== failingPage) return undefined;
        state.failed = true;
        return response(500).json(BOT_API_FAILURE);
    });
};
