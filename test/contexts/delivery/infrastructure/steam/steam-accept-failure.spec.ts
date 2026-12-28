import { SteamAcceptFailure } from "@/contexts/delivery/infrastructure/steam/steam-accept-failure";
import { SteamLoginError } from "@/contexts/delivery/external/steam/errors/steam-login.error";
import {
    STEAM_TEXTS,
    steamItemServerDown,
    steamNewDevice,
    steamNoConnection,
    steamNotLoggedIn,
    steamRateLimited,
    steamSocketClosed,
    steamStateUnread,
    steamTargetCannotTrade,
    steamTradeBan,
} from "../../external/steam/network/__mocks__/steam-errors.mock";

const BUSY = 10;
const INVENTED_SECRET = "0123456789abcdef01234567";

describe("SteamAcceptFailure", () => {
    it("Should tell the seller's ban from its cause only", () => {
        const failures = [steamTradeBan(), new Error(STEAM_TEXTS.tradeBan), steamTargetCannotTrade()];

        expect(failures.map((error) => new SteamAcceptFailure(error).isSellerBan())).toEqual([true, false, false]);
    });

    it.each([
        steamRateLimited(),
        steamNoConnection(),
        steamSocketClosed(),
        steamNotLoggedIn(),
        steamItemServerDown(),
        steamStateUnread("anything"),
        new SteamLoginError("paused"),
        new Error("Steam accept timed out after 30s"),
        new Error("HTTP error 502"),
        Object.assign(new Error("Steam is busy"), { eresult: BUSY }),
        Object.assign(new Error("getaddrinfo failed"), { code: "ENOTFOUND" }),
    ])("Should know as temporary: %s", (error) => {
        expect(new SteamAcceptFailure(error).isTemporary()).toBe(true);
    });

    it.each([steamNewDevice(), steamTargetCannotTrade(), new Error("Something new (15)")])(
        "Should not know as temporary: %s",
        (error) => {
            expect(new SteamAcceptFailure(error).isTemporary()).toBe(false);
        },
    );

    it.each([
        { secret: "a session id", text: `Refused, sessionid: ${INVENTED_SECRET} is over` },
        { secret: "a cookie", text: `Refused with sessionid=${INVENTED_SECRET}; now` },
        { secret: "a link", text: `Refused at https://steamcommunity.com/?key=${INVENTED_SECRET} now` },
    ])("Should hide $secret in Steam's message", ({ text }) => {
        const message = new SteamAcceptFailure(new Error(text)).describe();

        expect(message).toStartWith("Refused");
        expect(message).not.toContain(INVENTED_SECRET);
    });

    it("Should leave Steam's own sentences as they are", () => {
        expect(new SteamAcceptFailure(steamNewDevice()).describe()).toBe(STEAM_TEXTS.newDevice);
    });
});
