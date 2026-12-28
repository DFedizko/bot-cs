import { MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import {
    itemTaken,
    lockTimedOut,
    networkDown,
    replyLost,
    serverError,
} from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { HOUR, LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";

const BID_CALL = /\/bid$/;
const ANY_CALL = /./;
const NEXT_LOT_ID = LOT_ID + 1;
const FREE = { total: 10_000, reserved: 0 };

let world: LiveWorld;

const list = async (depositId = LOT_ID, endsAt: number | null = Date.now() + 3 * MINUTE) => {
    world.market.auctions.list(skinLot({ depositId, endsAt }));
    await world.pass(SECOND);
};

describe("Refused and lost bids", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        await world.wants(MARKET_NAME, 1_200);
    });

    afterEach(() => world.close());

    it("Should free the coins of a bid on an auction that already finished", async () => {
        world.account.socket.holdEvents();
        await list(LOT_ID, Date.now() + SECOND);
        world.account.socket.releaseEvents();
        await world.pass(SECOND);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE]);
        expect(await world.coins()).toEqual(FREE);
    });

    it("Should free the coins of an item somebody else already bought", async () => {
        world.market.failures.failNext(/\/withdraw$/, itemTaken());
        await list(LOT_ID, null);

        expect(await world.coins()).toEqual(FREE);
    });

    it("Should free the coins of a bid refused because the account is restricted", async () => {
        world.account.restrictFor(18 * MINUTE);
        await list();

        expect(await world.coins()).toEqual(FREE);
    });

    it.failing("Should send no more bids until the restriction ends", async () => {
        world.account.restrictFor(18 * MINUTE);
        await list();
        await list(NEXT_LOT_ID);

        expect(world.bidsOn(NEXT_LOT_ID)).toEqual([]);
    });

    it("Should bid again after the restriction ends", async () => {
        world.account.restrictFor(18 * MINUTE);
        await list();
        await world.pass(18 * MINUTE);
        await list(NEXT_LOT_ID);

        expect(world.market.auctions.bidOf(NEXT_LOT_ID).bidderId).toBe(world.account.id);
    });

    it("Should try again a few seconds after a lock timeout", async () => {
        world.market.failures.failNext(BID_CALL, lockTimedOut());
        await list();
        await world.pass(MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE, LOT_PRICE]);
    });

    it("Should bid the raised price when a rival bids during a lock timeout", async () => {
        world.market.failures.failNext(BID_CALL, lockTimedOut());
        await list();
        world.market.auctions.rivalBids(LOT_ID, LOT_PRICE);
        await world.pass(MINUTE);

        expect(world.market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_010, bidderId: world.account.id });
        expect((await world.coins()).reserved).toBe(1_010);
    });

    it("Should stop after a few lock timeouts in a row, with its coins free", async () => {
        world.market.failures.failFor(HOUR, BID_CALL, lockTimedOut());
        await list();
        await world.pass(2 * MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE, LOT_PRICE, LOT_PRICE]);
        expect(await world.coins()).toEqual(FREE);
    });

    it("Should not try again on an auction that ended during a lock timeout", async () => {
        world.market.failures.failNext(BID_CALL, lockTimedOut());
        await list(LOT_ID, Date.now() + 2 * SECOND);
        await world.pass(MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE]);
        expect(await world.coins()).toEqual(FREE);
    });

    it("Should wait for the end of the limit when it starts during a lock timeout", async () => {
        world.market.failures.failNext(BID_CALL, lockTimedOut());
        await list();
        world.market.requests.spendTheLimit();
        await list(NEXT_LOT_ID);
        await world.pass(45 * SECOND);
        const whileBlocked = world.bidsOn(LOT_ID);
        await world.pass(MINUTE);

        expect([whileBlocked, world.bidsOn(LOT_ID)]).toEqual([[LOT_PRICE], [LOT_PRICE, LOT_PRICE]]);
    });

    it.each([
        ["a lock timeout", lockTimedOut()],
        ["a server error", serverError()],
        ["no network", networkDown()],
    ])("Should free the coins of a bid that failed with %s", async (_, error) => {
        world.market.failures.failNext(BID_CALL, error);
        await list();

        expect(await world.coins()).toEqual(FREE);
    });

    it("Should find a bid whose reply was lost and never place it twice", async () => {
        world.market.failures.loseReplyOf(BID_CALL, replyLost());
        await list();

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE]);
        expect(await world.coins()).toEqual({ total: 10_000, reserved: LOT_PRICE });
    });

    it("Should find the lost bid later when the network was down for the check too", async () => {
        world.market.failures.loseReplyOf(BID_CALL, replyLost());
        world.market.failures.failFor(MINUTE, /user\/auctions$/, networkDown());
        await list(LOT_ID, Date.now() + 10 * MINUTE);
        await world.pass(6 * MINUTE);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE]);
        expect(await world.coins()).toEqual({ total: 10_000, reserved: LOT_PRICE });
    });

    it("Should free the coins once a bid that never arrived is checked again", async () => {
        world.market.failures.failFor(MINUTE, ANY_CALL, networkDown());
        await list();
        await world.pass(6 * MINUTE);

        expect(await world.coins()).toEqual(FREE);
    });
});
