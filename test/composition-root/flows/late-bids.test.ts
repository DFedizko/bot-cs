import { MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import type { CsgEvent } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import { LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";
import { buyNow } from "./__builders__/receiving.builder";

const BID_CALL = /\/bid$/;
const REPLY_MS = 2 * SECOND;
const MAX_CENTS = 1_045;
const BIDS_BEFORE_MAX = [LOT_PRICE, 1_015, 1_026];
const FREE = { total: 10_000, reserved: 0 };
const ARRIVALS: [string, (held: CsgEvent[]) => CsgEvent[]][] = [
    ["in order", (held) => held],
    ["twice and in the opposite order", (held) => [...held, ...held].toReversed()],
];

let world: LiveWorld;

const listAheadOfRival = (cents: number) => {
    world.market.auctions.list(skinLot());
    world.account.socket.holdEvents();
    world.market.auctions.rivalBids(LOT_ID, cents);
};
const beatEachBid = async (rivalBids: number[]): Promise<number[]> =>
    rivalBids.reduce<Promise<number[]>>(async (previous, cents) => {
        const reserved = await previous;
        await world.pass(SECOND);
        world.market.auctions.rivalBids(LOT_ID, cents);
        await world.pass(SECOND);
        return [...reserved, (await world.coins()).reserved];
    }, Promise.resolve([]));

describe("Purchases a rival gets to first", () => {
    describe("Late bids in a row", () => {
        beforeEach(async () => {
            world = await LiveWorld.open();
            await world.wants(MARKET_NAME, MAX_CENTS);
            BIDS_BEFORE_MAX.forEach(() => world.http.delayReplyOf(BID_CALL, REPLY_MS));
        });

        afterEach(() => world.close());

        it.each([1, 2] as const)(
            "Should raise after each refusal (%i) with only the last bid reserved",
            async (ending) => {
                world.market.auctions.lateBidEnding = ending;
                listAheadOfRival(1_005);
                const reserved = await beatEachBid([1_016, 1_027]);
                await world.pass(10 * SECOND);

                expect(reserved).toEqual([1_015, 1_026]);
                expect(world.bidsOn(LOT_ID)).toEqual([...BIDS_BEFORE_MAX, 1_037]);
                expect(world.market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_037, bidderId: world.account.id });
                expect(await world.coins()).toEqual({ total: 10_000, reserved: 1_037 });
            },
        );

        it.each(ARRIVALS)("Should stop at the max price with its coins free, with events %s", async (_, arrange) => {
            listAheadOfRival(1_005);
            await beatEachBid([1_016, 1_036]);
            await world.pass(10 * SECOND);
            world.account.socket.releaseEvents(arrange);
            await world.pass(MINUTE);

            expect(world.bidsOn(LOT_ID)).toEqual(BIDS_BEFORE_MAX);
            expect(await world.coins()).toEqual(FREE);
            expect(world.alerts()).toEqual([]);
        });
    });

    describe("Item somebody else bought first", () => {
        beforeEach(async () => {
            world = await LiveWorld.open();
        });

        afterEach(() => world.close());

        it.each([
            ["once", 1],
            ["twice", 2],
        ])("Should give the reserved coins back and not try again when told %s", async (_, times) => {
            await world.wants(MARKET_NAME, MAX_CENTS);
            world.market.auctions.list(skinLot({ endsAt: null }));
            world.account.socket.holdEvents();
            world.market.auctions.rivalBuys(LOT_ID);
            await world.pass(SECOND);
            world.account.socket.releaseEvents((held) => Array.from({ length: times }, () => held).flat());
            await world.pass(MINUTE);
            expect(await world.coins()).toEqual(FREE);
            await world.pass(5 * MINUTE);

            expect(world.http.bodiesOf(/\/withdraw$/)).toHaveLength(1);
            expect(world.alerts()).toEqual([]);
        });

        it("Should still buy the next one with all its coins", async () => {
            await world.wants(MARKET_NAME, MAX_CENTS);
            world.market.auctions.list(skinLot({ endsAt: null }));
            world.market.auctions.rivalBuys(LOT_ID);
            await world.pass(SECOND);
            const next = skinLot({ depositId: LOT_ID + 1, assetId: "32000000002" });
            await buyNow(world, next);

            expect(world.market.purchases.idOf(next.depositId)).toBeGreaterThan(0);
            expect(await world.availableCoins()).toBe(10_000 - LOT_PRICE);
        });
    });
});
