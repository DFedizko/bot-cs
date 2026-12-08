import type { SteamWebAccessToken } from "@/contexts/delivery/infrastructure/steam/steam-access-token-reader";
import type { SteamLogin } from "@/contexts/delivery/infrastructure/steam/steam-login";
import { SteamTradeError } from "@/contexts/delivery/infrastructure/steam/errors/steam-trade.error";
import { SteamSessionsFakeAdapter } from "./steam-sessions.fake-adapter";
import { STEAM_ACCESS_TOKEN, TRACKED_STEAM_ID } from "../http/csgoempire/__mocks__/trade-tracking.mock";

const OTHER_STEAM_ID = "76561198000000001";
const login: SteamLogin = {
    accountName: "seller",
    password: "password",
    sharedSecret: "c2hhcmVk",
    identitySecret: "aWRlbnRpdHk=",
};

describe("SteamSessions access token", () => {
    it("Should read the web access token of the logged in account", async () => {
        const token = await new SteamSessionsFakeAdapter().sessionFor(login).getWebAccessToken();

        expectTypeOf(token).toEqualTypeOf<SteamWebAccessToken>();
        expect(token).toEqual({ steamId: TRACKED_STEAM_ID, accessToken: STEAM_ACCESS_TOKEN });
    });

    it("Should tell which Steam account the token belongs to", async () => {
        const sessions = new SteamSessionsFakeAdapter([], { steamId: OTHER_STEAM_ID });

        const token = await sessions.sessionFor(login).getWebAccessToken();

        expect(token.steamId).toBe(OTHER_STEAM_ID);
    });

    it("Should fail when Steam gives no access token", async () => {
        const sessions = new SteamSessionsFakeAdapter([], { accessTokenUnavailable: true });

        await expect(sessions.sessionFor(login).getWebAccessToken()).rejects.toThrow(SteamTradeError);
    });
});
