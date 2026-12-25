import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { ACCOUNT_ID, MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { CsgRequestMeterFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-request-meter.fake";
import { LiveWorld, HOUR, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerSends } from "./__builders__/receiving.builder";
import { buyerAccepts, ownItem, sellItem, sentOffers } from "./__builders__/selling.builder";

const ANY_CALL = /./;
const AUCTION_CALL = /(\/bid|user\/auctions)$/;
const MARK_SENT = /\/sent$/;
const AUCTIONS = 10;
const MANY_AUCTIONS = 80;
const FREE = { total: 10_000, reserved: 0 };

let world: LiveWorld;

const loseDuringTheLimit = async (maxCents: number, runsForMs = 5 * MINUTE) => {
    await world.wants(MARKET_NAME, maxCents);
    world.market.auctions.list(skinLot({ endsAt: Date.now() + runsForMs }));
    await world.pass(SECOND);
    world.market.requests.spendTheLimit();
    world.market.auctions.rivalBids(LOT_ID);
    await world.pass(SECOND);
};
const callsWhileBlocked = async (call = ANY_CALL): Promise<number> => {
    const before = world.http.bodiesOf(call).length;
    await world.pass(45 * SECOND);
    return world.http.bodiesOf(call).length - before;
};

describe("CSGOEmpire request limit", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        await world.pass(2 * MINUTE);
    });

    afterEach(() => world.close());

    it("Should free the coins of a bid refused by the limit and bid again after it", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.market.requests.spendTheLimit();
        world.market.auctions.list(skinLot());
        await world.pass(SECOND);
        expect(await world.coins()).toEqual(FREE);

        await world.pass(MINUTE);
        world.market.auctions.list(skinLot({ depositId: LOT_ID + 1 }));
        await world.pass(SECOND);
        expect(world.market.auctions.bidOf(LOT_ID + 1).bidderId).toBe(world.account.id);
    });

    it.failing("Should not call the marketplace while it is blocked, even when new items arrive", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.market.requests.spendTheLimit();
        world.market.auctions.list(skinLot());
        await world.pass(SECOND);
        world.market.auctions.list(skinLot({ depositId: LOT_ID + 1 }));

        expect(await callsWhileBlocked()).toBe(0);
    });

    it("Should make its first bid after the limit refused it, while the auction still runs", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.market.requests.spendTheLimit();
        world.market.auctions.list(skinLot({ endsAt: Date.now() + 5 * MINUTE }));
        await world.pass(2 * MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([1_000, 1_000]);
        expect((await world.coins()).reserved).toBe(1_000);
    });

    it("Should answer the last price once when rivals kept bidding during the limit", async () => {
        await loseDuringTheLimit(1_200);
        world.market.auctions.rivalBids(LOT_ID);
        await world.pass(20 * SECOND);
        world.market.auctions.rivalBids(LOT_ID);
        await world.pass(2 * MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([1_000, 1_020, 1_040]);
        expect((await world.coins()).reserved).toBe(1_040);
    });

    it("Should leave after the limit when rivals went above the max price during it", async () => {
        await loseDuringTheLimit(1_030);
        world.market.auctions.rivalBids(LOT_ID, 1_100);
        await world.pass(2 * MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([1_000, 1_020]);
        expect(world.events("auction.left")).toHaveLength(1);
        expect(await world.coins()).toEqual(FREE);
    });

    it("Should ask nothing about an auction that ended during the limit", async () => {
        await loseDuringTheLimit(1_200, 30 * SECOND);
        const before = world.http.bodiesOf(AUCTION_CALL).length;
        await world.pass(2 * MINUTE);

        expect(world.http.bodiesOf(AUCTION_CALL)).toHaveLength(before);
        expect(await world.coins()).toEqual(FREE);
    });

    it("Should not try a refused bid again while the limit lasts", async () => {
        await loseDuringTheLimit(1_200);

        expect(await callsWhileBlocked(AUCTION_CALL)).toBe(0);
    });

    it("Should bid on every refused auction after the limit without reaching it again", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.market.requests.spendTheLimit();
        const lots = Array.from({ length: MANY_AUCTIONS }, (_, index) => LOT_ID + index);
        const endsAt = Date.now() + 10 * MINUTE;
        lots.forEach((depositId) => world.market.auctions.list(skinLot({ depositId, endsAt, priceCents: 100 })));
        await world.pass(SECOND);
        const refusals = world.market.requests.refusals;
        await world.pass(4 * MINUTE);

        expect(world.market.requests.refusals).toBe(refusals);
        expect(lots.filter((id) => world.market.auctions.bidOf(id).bidderId !== ACCOUNT_ID)).toEqual([]);
    });

    it("Should give up after a few tries when the limit never ends", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.market.failures.failFor(HOUR, AUCTION_CALL, rateLimited());
        world.market.auctions.list(skinLot({ endsAt: Date.now() + HOUR }));
        await world.pass(20 * MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([1_000]);
        expect(world.events("bid.postponed")).toHaveLength(2);
        expect(await world.coins()).toEqual(FREE);
    });

    it("Should answer after the limit a rival who bid during it, while the auction still runs", async () => {
        await world.wants(MARKET_NAME, 1_200);
        world.market.auctions.list(skinLot({ endsAt: Date.now() + 5 * MINUTE }));
        await world.pass(SECOND);
        world.market.requests.spendTheLimit();
        world.market.auctions.rivalBids(LOT_ID);
        await world.pass(4 * MINUTE);

        expect(world.market.auctions.bidOf(LOT_ID).bidderId).toBe(world.account.id);
    });

    it("Should mark a sale as sent once after the limit refuses the first try", async () => {
        ownItem(world);
        world.market.failures.failFor(MINUTE, MARK_SENT, rateLimited());
        const id = await sellItem(world);
        await world.pass(10 * SECOND);
        const tries = world.http.bodiesOf(MARK_SENT).length;
        expect(await callsWhileBlocked(MARK_SENT)).toBe(0);
        await world.pass(10 * MINUTE);

        expect(tries).toBe(1);
        expect(sentOffers(world)).toHaveLength(1);
        expect(world.market.deposits.markedAsSent).toEqual([id]);
    });

    it("Should finish a sale after the limit blocked every call in the middle of it", async () => {
        ownItem(world);
        const id = await sellItem(world);
        await world.pass(3 * SECOND);
        world.market.requests.spendTheLimit();
        await world.pass(10 * MINUTE);

        expect(sentOffers(world)).toHaveLength(1);
        expect(world.market.deposits.markedAsSent).toEqual([id]);
    });

    it("Should stay under the limit in a busy hour", async () => {
        ownItem(world);
        await world.wants(MARKET_NAME, 1_500);
        const bought = skinLot({ depositId: LOT_ID + 100, assetId: "32000000100", priceCents: 500 });
        await buyNow(world, bought);
        sellerSends(world, bought);
        const saleId = await sellItem(world);
        const lots = Array.from({ length: AUCTIONS }, (_, index) => LOT_ID + index);
        lots.forEach((depositId) => world.market.auctions.list(skinLot({ depositId, priceCents: 800 })));
        await world.pass(10 * SECOND);
        lots.forEach((depositId) => world.market.auctions.rivalBids(depositId));
        await world.pass(10 * SECOND);
        lots.forEach((depositId) => world.market.auctions.rivalBids(depositId));
        await world.pass(5 * MINUTE);
        buyerAccepts(world, saleId);
        await world.pass(HOUR);

        expect(ourItems(world)).toEqual([MARKET_NAME]);
        expect(lots.map((id) => world.market.auctions.bidOf(id).bidderId)).toEqual(lots.map(() => ACCOUNT_ID));
        expect(world.market.requests.refusals).toBe(0);
        expect(world.market.requests.busiestWindow).toBeLessThan(CsgRequestMeterFake.MAX_REQUESTS);
    });
});
