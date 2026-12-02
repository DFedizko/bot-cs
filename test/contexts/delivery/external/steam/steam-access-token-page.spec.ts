import { readWebAccessToken } from "@/contexts/delivery/external/steam/steam-access-token-page";
import { SteamTradeError } from "@/contexts/delivery/infrastructure/steam/errors/steam-trade.error";
import { STEAM_ACCESS_TOKEN, TRACKED_STEAM_ID } from "../http/csgoempire/__mocks__/trade-tracking.mock";

const SUCCESS = 1;
const FAILURE = 2;
const page = { success: SUCCESS, data: { webapi_token: STEAM_ACCESS_TOKEN } };

describe("readWebAccessToken", () => {
    it("Should read the web api token of the logged in account", () => {
        const token = readWebAccessToken(page, TRACKED_STEAM_ID);

        expect(token).toEqual({ steamId: TRACKED_STEAM_ID, accessToken: STEAM_ACCESS_TOKEN });
    });

    it.each([
        { scenario: "Steam answered no page", answer: undefined },
        { scenario: "Steam reported a failure", answer: { ...page, success: FAILURE } },
        { scenario: "the page has no data", answer: { success: SUCCESS } },
        { scenario: "the page has no token", answer: { success: SUCCESS, data: {} } },
        { scenario: "the token is empty", answer: { success: SUCCESS, data: { webapi_token: "" } } },
    ])("Should refuse when $scenario", ({ answer }) => {
        expect(() => readWebAccessToken(answer, TRACKED_STEAM_ID)).toThrow(SteamTradeError);
    });

    it("Should refuse a token whose Steam account is unknown", () => {
        expect(() => readWebAccessToken(page, undefined)).toThrow(SteamTradeError);
    });

    it("Should never put the token in its error", () => {
        expect(() => readWebAccessToken(page, undefined)).not.toThrow(STEAM_ACCESS_TOKEN);
    });
});
