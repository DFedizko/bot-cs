import { TradeUrlPartner } from "@/contexts/trading/deposit/application/trade-url-partner";

const TRADE_URL = "https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=REDACTED";
const PARTNER_STEAM_ID = "76561201960265729";

describe("TradeUrlPartner", () => {
    it("Should turn the trade URL's partner into the buyer's Steam id", () => {
        const steamId = TradeUrlPartner.steamIdOf(TRADE_URL);

        expect(steamId).toBe(PARTNER_STEAM_ID);
    });

    it("Should find no partner in a trade URL without one", () => {
        const steamId = TradeUrlPartner.steamIdOf("https://steamcommunity.com/tradeoffer/new/?token=REDACTED");

        expect(steamId).toBeUndefined();
    });

    it("Should find no partner when it is not plain digits", () => {
        const steamId = TradeUrlPartner.steamIdOf("https://steamcommunity.com/tradeoffer/new/?partner=1e3&token=x");

        expect(steamId).toBeUndefined();
    });

    it("Should find no partner in text that is not a URL", () => {
        const steamId = TradeUrlPartner.steamIdOf("not a url");

        expect(steamId).toBeUndefined();
    });

    it("Should find no partner in a URL off Steam", () => {
        const steamId = TradeUrlPartner.steamIdOf(
            "https://steamcommunity.evil.com/tradeoffer/new/?partner=4000000001&token=x",
        );

        expect(steamId).toBeUndefined();
    });
});
