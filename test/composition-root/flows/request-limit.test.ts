import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { ACCOUNT_ID, MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { CsgRequestMeterFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-request-meter.fake";
import { LiveWorld, HOUR, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerSends } from "./__builders__/receiving.builder";
import { buyerAccepts, ownItem, sellItem, sentOffers } from "./__builders__/selling.builder";

const ANY_CALL = /./;
const MARK_SENT = /\/sent$/;
const AUCTIONS = 10;
const FREE = { total: 10_000, reserved: 0 };

let world: LiveWorld;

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

    it.failing("Should answer after the limit a rival who bid during it, while the auction still runs", async () => {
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
