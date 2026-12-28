import { TradeUrl } from "@/contexts/delivery/domain/sale-offer/trade-url";
import { InvalidTradeUrlError } from "@/contexts/delivery/domain/sale-offer/errors/invalid-trade-url.error";
import { BUYER_STEAM_ID, BUYER_TRADE_URL, TRADE_TOKEN } from "../__builders__/sale.builder";

const INVALID_URLS = [
    "not a url",
    `http://steamcommunity.com/tradeoffer/new/?partner=2039734271&token=${TRADE_TOKEN}`,
    `https://steamcommunity.com.evil.io/tradeoffer/new/?partner=2039734271&token=${TRADE_TOKEN}`,
    `https://evil.io/tradeoffer/new/?partner=2039734271&token=${TRADE_TOKEN}`,
    `https://steamcommunity.com/tradeoffer/other/?partner=2039734271&token=${TRADE_TOKEN}`,
    `https://steamcommunity.com/tradeoffer/new/?token=${TRADE_TOKEN}`,
    `https://steamcommunity.com/tradeoffer/new/?partner=12ab&token=${TRADE_TOKEN}`,
    `https://steamcommunity.com/tradeoffer/new/?partner=0&token=${TRADE_TOKEN}`,
    "https://steamcommunity.com/tradeoffer/new/?partner=2039734271",
    "https://steamcommunity.com/tradeoffer/new/?partner=2039734271&token=bad token!",
    `https://steamcommunity.com/tradeoffer/new/?partner=2039734271&partner=2039734270&token=${TRADE_TOKEN}`,
];

describe("TradeUrl", () => {
    it("Should read the partner's Steam id 64 from the partner account id", () => {
        const tradeUrl = new TradeUrl(BUYER_TRADE_URL);

        expect(tradeUrl.getPartnerSteamId()).toBe(BUYER_STEAM_ID);
    });

    it("Should keep the url as given", () => {
        const tradeUrl = new TradeUrl(BUYER_TRADE_URL);

        expect(tradeUrl.getValue()).toBe(BUYER_TRADE_URL);
    });

    it.each(INVALID_URLS)("Should reject %p", (url) => {
        const create = () => new TradeUrl(url);

        expect(create).toThrow(InvalidTradeUrlError);
    });
});
