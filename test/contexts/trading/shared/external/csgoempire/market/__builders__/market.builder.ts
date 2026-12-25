import { MARKET_NAME, SELLER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { CsgMarketFake } from "../csg-market.fake";
import type { CsgAccountProps } from "../csg-account.fake";
import type { Lot } from "../csg-auctions.fake";

export const OUR_ID = 303119;
export const LOT_ID = 51_000_001;
export const ITEM_ID = 71_000_001;
export const ITEM_ASSET_ID = "33000000001";
export const ITEM_VALUE = 1_000;
export const START = Date.parse("2026-12-20T12:00:00Z");

const accountProps = (overrides: Partial<CsgAccountProps> = {}): CsgAccountProps => ({
    id: OUR_ID,
    name: "our-account",
    steamId: "76561201960265770",
    tradeUrl: "https://steamcommunity.com/tradeoffer/new/?partner=4000000042&token=our-tok1",
    balance: 10_000,
    ...overrides,
});

export const lot = (overrides: Partial<Lot> = {}): Lot => ({
    depositId: LOT_ID,
    marketName: MARKET_NAME,
    assetId: "32000000001",
    commodity: false,
    priceCents: 1_000,
    suggestedCents: 1_000,
    sellerSteamId: SELLER_STEAM_ID,
    endsAt: Date.now() + 180_000,
    ...overrides,
});

export const openMarket = () => {
    const market = new CsgMarketFake();
    const account = market.join(accountProps());
    const buyer = market.join(accountProps({ id: OUR_ID + 1, name: "a-buyer", steamId: "76561201960265771" }));
    account.own({ itemId: ITEM_ID, assetId: ITEM_ASSET_ID, marketName: "Sold Item", valueCents: ITEM_VALUE });
    return { market, account, buyer, http: market.clientFor(account) };
};

export const listenTo = (account: ReturnType<typeof openMarket>["account"], event: string): unknown[] => {
    const received: unknown[] = [];
    account.socket.on(event, (payload) => received.push(payload));
    account.socket.connect();
    account.socket.emit("identify");
    account.socket.emit("filters");
    return received;
};

export const refusalOf = (call: Promise<unknown>): Promise<unknown> =>
    call.then(
        () => undefined,
        (error: unknown) => error,
    );
