import { delay } from "msw";
import { botApiHttp } from "@/__mocks__/bot-api-failure.mock";
import { tradesSummaryBodyMock } from "./trades-summary-body.mock";

export const tradesSummaryPendingMock = () =>
    botApiHttp.get("/accounts/{accountId}/trade-records/summary", async ({ response }) => {
        await delay("infinite");
        return response(200).json(tradesSummaryBodyMock());
    });
