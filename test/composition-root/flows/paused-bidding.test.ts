import { CASE_NAME, MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import {
    AUCTION_PARTICIPATION_REPO,
    ON_APPROVED_IN_AUCTION,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { lockTimedOut } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { ActivityPage } from "./__builders__/activity-page.builder";
import { LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { caseLot, LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";
import { pauseBidding, readPause, resumeBidding } from "./__builders__/pausing.builder";
import { ANY_PRICE, buyNow, statusOf } from "./__builders__/receiving.builder";

const BID_CALL = /\/bid$/;
const WITHDRAW_CALL = /\/withdraw$/;
const SLOW_REPLY_MS = 3 * SECOND;
const MAX_CENTS = 1_045;
const NEXT_LOT_ID = LOT_ID + 1;
const FREE = { total: 10_000, reserved: 0 };

let world: LiveWorld;

const listLot = async (depositId = LOT_ID) => {
    world.market.auctions.list(skinLot({ depositId }));
    await world.pass(SECOND);
};
const rivalBids = async () => {
    world.market.auctions.rivalBids(LOT_ID);
    await world.pass(SECOND);
};
const joinAndPause = async () => {
    await listLot();
    await pauseBidding(world);
};

describe("Paused bidding", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        await world.wants(MARKET_NAME, MAX_CENTS);
    });

    afterEach(() => world.close());

    it("Should ignore wanted items in auction and off auction, and count them", async () => {
        await pauseBidding(world);

        await listLot();
        await buyNow(world, caseLot({ depositId: NEXT_LOT_ID }));
        await world.pass(MINUTE);

        expect([world.bidsOn(LOT_ID), world.http.bodiesOf(WITHDRAW_CALL), await world.coins()]).toEqual([[], [], FREE]);
        expect(world.events(BIDDING_LOG_EVENTS.ITEMS_EVALUATED)[0]?.fields).toMatchObject({ evaluated: 0, paused: 2 });
    });

    it("Should bid on the next item after resuming, and never go back for the missed ones", async () => {
        await pauseBidding(world);
        await listLot();

        await resumeBidding(world);
        await listLot(NEXT_LOT_ID);

        expect([world.bidsOn(LOT_ID), world.bidsOn(NEXT_LOT_ID)]).toEqual([[], [LOT_PRICE]]);
    });

    it("Should answer rivals up to the max of an auction it already joined, then leave it", async () => {
        await joinAndPause();

        await rivalBids();
        await rivalBids();
        await rivalBids();

        expect(world.bidsOn(LOT_ID)).toEqual([1_000, 1_020, 1_040]);
        expect(world.events(BIDDING_LOG_EVENTS.AUCTION_LEFT)).toHaveLength(1);
        expect(await world.coins()).toEqual(FREE);
    });

    it("Should bid on an item approved right before the pause", async () => {
        const placing = await world.bot.getAsync(ON_APPROVED_IN_AUCTION);
        const placeBid = placing.on.bind(placing);
        jest.spyOn(placing, "on").mockImplementation(async (approved) => {
            await pauseBidding(world);
            await placeBid(approved);
        });

        await listLot();

        expect([(await readPause(world)).paused, world.bidsOn(LOT_ID)]).toEqual([true, [LOT_PRICE]]);
        expect((await world.coins()).reserved).toBe(LOT_PRICE);
        expect(await world.bot.get(AUCTION_PARTICIPATION_REPO).findAll()).toHaveLength(1);
    });

    it("Should finish a bid that is on its way", async () => {
        world.http.delayReplyOf(BID_CALL, SLOW_REPLY_MS);
        await joinAndPause();
        await world.pass(SLOW_REPLY_MS);

        expect(await world.coins()).toEqual({ total: 10_000, reserved: LOT_PRICE });
        expect(await world.bot.get(AUCTION_PARTICIPATION_REPO).findAll()).toHaveLength(1);
    });

    it("Should make the retry of a bid that waits", async () => {
        world.market.failures.failNext(BID_CALL, lockTimedOut());
        await joinAndPause();
        const whenPaused = world.bidsOn(LOT_ID);
        await world.pass(10 * SECOND);

        expect([whenPaused, world.bidsOn(LOT_ID)]).toEqual([[LOT_PRICE], [LOT_PRICE, LOT_PRICE]]);
        expect((await world.coins()).reserved).toBe(LOT_PRICE);
    });

    it("Should finish a direct purchase that is on its way", async () => {
        world.http.delayReplyOf(WITHDRAW_CALL, SLOW_REPLY_MS);
        await buyNow(world, caseLot());
        await pauseBidding(world);
        await world.pass(MINUTE);

        expect((await world.recordOf(LOT_ID))?.purchaseCents).toBe(LOT_PRICE);
        expect(await statusOf(world, caseLot())).toBe(TradeRecordStatus.RECEIVING);
        expect(await world.availableCoins()).toBe(10_000 - LOT_PRICE);
    });

    it("Should take a new max while paused and follow it after resuming", async () => {
        await pauseBidding(world);
        await world.wants(CASE_NAME, ANY_PRICE);
        await resumeBidding(world);

        world.market.auctions.list(caseLot());
        await world.pass(SECOND);

        expect(world.bidsOn(LOT_ID)).toEqual([LOT_PRICE]);
    });

    it("Should tell the live page when it is paused and resumed, and nothing about the ignored items", async () => {
        const page = await ActivityPage.open(world);
        const pausedAt = Date.now();

        await pauseBidding(world);
        await listLot();
        const { bidding, quiet } = (await ActivityPage.open(world)).state;
        await resumeBidding(world);
        await world.pass(SECOND);

        expect([bidding, quiet.checkedItems]).toEqual([{ paused: true, since: pausedAt }, 0]);
        expect(page.kinds).toEqual(["bidding_paused", "bidding_resumed"]);
    });

    describe("After a restart", () => {
        it("Should still be paused since the same moment, and say it on the live page", async () => {
            await pauseBidding(world);
            const before = await readPause(world);

            await world.restart();
            await listLot();

            const { state } = await ActivityPage.open(world);
            expect(before).toEqual({ paused: true, since: expect.any(Number) });
            expect([await readPause(world), state.bidding]).toEqual([before, before]);
            expect(world.bidsOn(LOT_ID)).toEqual([]);
        });

        it("Should still answer rivals in an auction it had joined", async () => {
            await joinAndPause();

            await world.restart();
            await rivalBids();

            expect(world.market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_020, bidderId: world.account.id });
        });

        it("Should answer on its start a rival who bid while it was down", async () => {
            await joinAndPause();
            world.market.auctions.rivalBids(LOT_ID);

            await world.restart();
            await world.pass(5 * SECOND);

            expect(world.market.auctions.bidOf(LOT_ID).bidderId).toBe(world.account.id);
        });
    });
});
