import { describe, expect, it } from "bun:test";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { createMockBiddingPauses } from "@/shared/adapters/mock-bot-api/create-mock-bidding-pauses";

const ACCOUNT_ID = "9000003";
const PAUSED_AT = 1_795_000_000_000;
const urlOf = (accountId: string) => `${TEST_BOT_API_URL}/accounts/${accountId}/bidding`;

const read = async (accountId: string) => (await fetch(urlOf(accountId))).json() as Promise<unknown>;

const change = (accountId: string, paused: boolean) =>
    fetch(urlOf(accountId), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paused }),
    });

describe("createMockBiddingHandlers", () => {
    it("Should say bidding isn't paused at first", async () => {
        mswServer.use(...mockBotApiMock());

        expect(await read(ACCOUNT_ID)).toEqual({ paused: false, since: null });
    });

    it("Should pause and resume one account", async () => {
        mswServer.use(...mockBotApiMock({ biddingPauses: createMockBiddingPauses({}, () => PAUSED_AT) }));

        await change(ACCOUNT_ID, true);
        const paused = [await read(ACCOUNT_ID), await read("9000004")];
        await change(ACCOUNT_ID, false);

        expect(paused).toEqual([
            { paused: true, since: PAUSED_AT },
            { paused: false, since: null },
        ]);
        expect(await read(ACCOUNT_ID)).toEqual({ paused: false, since: null });
    });

    it("Should keep the start of a pause that is asked for again", async () => {
        const times = [PAUSED_AT, PAUSED_AT + 1];
        const biddingPauses = createMockBiddingPauses({}, () => times.shift() ?? 0);
        const heard: Array<unknown> = [];
        biddingPauses.subscribe((accountId, pause) => heard.push([accountId, pause]));
        mswServer.use(...mockBotApiMock({ biddingPauses }));

        await change(ACCOUNT_ID, true);
        await change(ACCOUNT_ID, true);

        expect(heard).toEqual([[ACCOUNT_ID, { paused: true, since: PAUSED_AT }]]);
    });
});
