import { readSessionAccessToken } from "@/contexts/delivery/external/steam/steam-session-token";
import { SteamTradeError } from "@/contexts/delivery/infrastructure/steam/errors/steam-trade.error";
import { STEAM_ACCESS_TOKEN, TRACKED_STEAM_ID } from "../http/csgoempire/__mocks__/trade-tracking.mock";

const OTHER_STEAM_ID = "76561198000000001";
const loginCookie = (steamId: string, token: string) => `steamLoginSecure=${steamId}%7C%7C${token}; Path=/; Secure`;
const SESSION_COOKIE = "sessionid=abc123";
const cookies = [SESSION_COOKIE, loginCookie(TRACKED_STEAM_ID, STEAM_ACCESS_TOKEN)];

describe("readSessionAccessToken", () => {
    it("Should read the access token of the logged in account from its login cookie", () => {
        const token = readSessionAccessToken(cookies, TRACKED_STEAM_ID);

        expect(token).toEqual({ steamId: TRACKED_STEAM_ID, accessToken: STEAM_ACCESS_TOKEN });
    });

    it("Should read a login cookie that is not url encoded", () => {
        const token = readSessionAccessToken(
            [`steamLoginSecure=${TRACKED_STEAM_ID}||${STEAM_ACCESS_TOKEN}`],
            TRACKED_STEAM_ID,
        );

        expect(token.accessToken).toBe(STEAM_ACCESS_TOKEN);
    });

    it.each([
        { scenario: "there is no login cookie", given: [SESSION_COOKIE] },
        { scenario: "the cookie holds no token", given: [`steamLoginSecure=${TRACKED_STEAM_ID}`] },
        { scenario: "the token is not a JWT", given: [loginCookie(TRACKED_STEAM_ID, "not-a-jwt")] },
        { scenario: "the cookie belongs to another account", given: [loginCookie(OTHER_STEAM_ID, STEAM_ACCESS_TOKEN)] },
    ])("Should refuse when $scenario", ({ given }) => {
        expect(() => readSessionAccessToken(given, TRACKED_STEAM_ID)).toThrow(SteamTradeError);
    });

    it("Should refuse when the logged in account is unknown", () => {
        expect(() => readSessionAccessToken(cookies, undefined)).toThrow(SteamTradeError);
    });

    it("Should never put the token in its error", () => {
        expect(() =>
            readSessionAccessToken([loginCookie(OTHER_STEAM_ID, STEAM_ACCESS_TOKEN)], TRACKED_STEAM_ID),
        ).not.toThrow(STEAM_ACCESS_TOKEN);
    });
});
