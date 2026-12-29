import { ACTIVITY_LOG_EVENTS } from "@/contexts/activity/application/activity.log-events";
import { ACTIVITY_LOG } from "@/contexts/activity/external/di/activity.identifiers";
import { CASE_NAME, MARKET_NAME, SELLER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { BUYER_STEAM_ID, BUYER_TRADE_URL } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { steamSocketClosed } from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import { ActivityPage } from "./__builders__/activity-page.builder";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import { caseLot, LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";
import { ANY_PRICE, buyNow, sellerSends } from "./__builders__/receiving.builder";
import { buyerAccepts, LISTING_PRICE, ownItem, SALE_TIME, sellItem } from "./__builders__/selling.builder";

const RIVAL_ID = "777001";
const PRIVATE_VALUES = [OUR_STEAM_ID, SELLER_STEAM_ID, BUYER_STEAM_ID, BUYER_TRADE_URL, RIVAL_ID, "token=", "7656119"];
const MAX_CENTS = 1_200;
const NEXT_BID = 1_020;
const UNTIL_PURCHASE_SHOWS = 6 * MINUTE;
const UNTIL_OFFER_ACCEPTED = 5 * MINUTE;
const CANCEL_CALL = /^decline$/;
const UNTIL_SALE_TIMES_OUT = DAY;
const TRADE_PROTECTION = 7 * DAY + HOUR;

let world: LiveWorld;

const startAuction = async (maxCents = MAX_CENTS) => {
    await world.wants(MARKET_NAME, maxCents);
    world.market.auctions.list(skinLot());
    await world.pass(2 * SECOND);
};
const rivalBids = async () => {
    world.market.auctions.rivalBids(LOT_ID);
    await world.pass(2 * SECOND);
};
const sellAnItem = async () => {
    ownItem(world);
    const id = await sellItem(world);
    await world.pass(SALE_TIME);
    buyerAccepts(world, id);
    await world.pass(MINUTE);
    await world.pass(TRADE_PROTECTION, 10 * MINUTE);
};

describe("Live activity", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should tell in order how the bot bids, is outbid, bids again, wins and receives", async () => {
        const page = await ActivityPage.open(world);

        await startAuction();
        await rivalBids();
        await world.pass(UNTIL_PURCHASE_SHOWS);
        sellerSends(world, skinLot());
        await world.pass(UNTIL_OFFER_ACCEPTED);
        world.market.purchases.completes(LOT_ID);
        await world.pass(SECOND);

        const told = page.kinds.filter((kind, index, kinds) => kind !== kinds[index - 1]);
        expect(told).toEqual([
            "approved",
            "leading",
            "bid_placed",
            "outbid",
            "leading",
            "bid_placed",
            "won",
            "awaiting_offer",
            "offer_accepted",
            "received",
        ]);
        expect(new Set(page.live.map((entry) => "itemId" in entry && entry.itemId))).toEqual(new Set([String(LOT_ID)]));
    });

    it("Should show a page that opens in the middle where the auction stands", async () => {
        await startAuction();
        await rivalBids();

        const { state } = await ActivityPage.open(world);

        expect(state).toMatchObject({ connection: { isConnected: true }, today: { won: 0 } });
        expect(state.skins).toMatchObject([
            {
                itemId: String(LOT_ID),
                itemName: MARKET_NAME,
                stage: "bidding",
                openingPriceCents: LOT_PRICE,
                maxCents: MAX_CENTS,
                highestBid: { priceCents: NEXT_BID, by: "us" },
                ladder: { total: 3, ours: 2, bids: [{ by: "us" }, { by: "other" }, { by: "us" }] },
            },
        ]);
        expect(state.skins[0]?.respondedInMs).toBeNumber();
    });

    it("Should tell a reconnecting page only what it missed", async () => {
        const page = await ActivityPage.open(world);
        await startAuction();
        page.close();
        const lastId = page.messages.at(-1)?.id;
        await rivalBids();

        const back = await ActivityPage.open(world, lastId);

        expect(back.kinds).toEqual(expect.arrayContaining(["outbid", "bid_placed"]));
        expect(back.messages.some(({ name, id }) => name === "state" || id === lastId)).toBe(false);
    });

    it("Should tell an auction left because the price passed our maximum", async () => {
        await startAuction(LOT_PRICE);
        await rivalBids();

        const { state } = await ActivityPage.open(world);

        expect(state).toMatchObject({ skins: [], finished: [{ result: "left" }], today: { left: 1 } });
    });

    it("Should tell a direct purchase", async () => {
        const page = await ActivityPage.open(world);

        await buyNow(world, caseLot());

        expect(page.kinds).toEqual(expect.arrayContaining(["bought", "approved"]));
        expect((await ActivityPage.open(world)).state.skins).toMatchObject([
            { itemName: CASE_NAME, stage: "receiving", maxCents: ANY_PRICE },
        ]);
    });

    it("Should tell a sale until the coins arrive and bring it back after a restart", async () => {
        const page = await ActivityPage.open(world);

        await sellAnItem();
        await world.restart();
        const { state } = await ActivityPage.open(world);

        const told = page.kinds.filter((kind) => kind !== "online" && kind !== "offline");
        expect(told).toEqual(["listed", "buyer_found", "sale_offer_sent", "held", "sale_accepted", "credited"]);
        expect(state.finished).toMatchObject([{ result: "credited", priceCents: LISTING_PRICE }]);
        expect(state.entries.map(({ kind }) => kind)).not.toContain("credited");
    });

    it("Should keep a sale finished when Steam cancels its offer only later", async () => {
        ownItem(world);
        await sellItem(world);
        await world.pass(SALE_TIME);
        world.steam.failures.failNext(CANCEL_CALL, steamSocketClosed());
        await world.pass(UNTIL_SALE_TIMES_OUT, MINUTE);

        const page = await ActivityPage.open(world);

        expect(page.state.entries.at(-1)).toMatchObject({ kind: "sale_offer_cancelled" });
        expect(page.state.skins).toEqual([]);
        expect(page.state.finished).toMatchObject([{ result: "listing_cancelled" }]);
    });

    it("Should tell when the bot loses the marketplace and finds it again", async () => {
        const page = await ActivityPage.open(world);

        world.account.socket.disconnect();
        world.account.socket.connect();
        await world.pass(SECOND);

        expect(page.kinds).toEqual(["offline", "online"]);
    });

    it("Should tell nothing private about the account, its sellers, buyers or rivals", async () => {
        const page = await ActivityPage.open(world);

        await startAuction();
        await rivalBids();
        await world.pass(UNTIL_PURCHASE_SHOWS);
        sellerSends(world, skinLot());
        await world.pass(UNTIL_OFFER_ACCEPTED);
        await sellAnItem();
        const later = await ActivityPage.open(world);

        const told = JSON.stringify([page.messages, later.messages]);
        expect(page.kinds).toEqual(expect.arrayContaining(["offer_accepted", "credited"]));
        expect(PRIVATE_VALUES.filter((value) => told.includes(value))).toEqual([]);
    });

    it("Should bid just the same when the live activity fails", async () => {
        jest.spyOn(world.bot.get(ACTIVITY_LOG), "append").mockImplementation(() => {
            throw new Error("the page is broken");
        });

        await startAuction();
        await rivalBids();

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE, NEXT_BID]);
        expect(world.events(ACTIVITY_LOG_EVENTS.EVENT_NOT_SHOWN).length).toBeGreaterThan(0);
    });
});
