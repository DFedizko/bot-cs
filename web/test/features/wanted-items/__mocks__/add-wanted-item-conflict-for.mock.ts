import { botApiHttp } from "@/__mocks__/bot-api-failure.mock";

const ALREADY_EXISTS = { code: "WANTED_ITEM_ALREADY_EXISTS", message: "The account already wants the item" };

export const addWantedItemConflictForMock = (wantedName: string) =>
    botApiHttp.post("/accounts/{accountId}/wanted-items", async ({ request, response }) => {
        const body = await request.clone().json();
        return body?.name === wantedName ? response(409).json(ALREADY_EXISTS) : undefined;
    });
