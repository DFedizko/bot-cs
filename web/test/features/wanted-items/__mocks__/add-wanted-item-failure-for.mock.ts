import { BOT_API_FAILURE, botApiHttp } from "@/__mocks__/bot-api-failure.mock";

export const addWantedItemFailureForMock = (failingName: string) =>
    botApiHttp.post("/accounts/{accountId}/wanted-items", async ({ request, response }) => {
        const body = await request.clone().json();
        return body?.name === failingName ? response(500).json(BOT_API_FAILURE) : undefined;
    });
