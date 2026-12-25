import { CASE_NAME, MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { caseLot, LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";

const SECOND_LOT_ID = LOT_ID + 1;
const THIRD_LOT_ID = LOT_ID + 2;
const COINS_FOR_TWO = 2_500;

let world: LiveWorld;

const joinThreeAuctions = async () => {
    await world.wants(MARKET_NAME, 1_200);
    await world.wants(CASE_NAME, 1_200);
    world.market.auctions.list(skinLot());
    await world.pass(SECOND);
    world.market.auctions.list(caseLot({ depositId: SECOND_LOT_ID, assetId: "32000000002" }));
    await world.pass(SECOND);
    world.market.auctions.list(skinLot({ depositId: THIRD_LOT_ID, assetId: "32000000003" }));
    await world.pass(SECOND);
};

describe("Several auctions at once", () => {
    beforeEach(async () => {
        world = await LiveWorld.open(COINS_FOR_TWO);
    });

    afterEach(() => world.close());

    it("Should bid only on the auctions its balance covers", async () => {
        await joinThreeAuctions();

        expect([LOT_ID, SECOND_LOT_ID, THIRD_LOT_ID].map((id) => world.bidsOn(id))).toEqual([
            [LOT_PRICE],
            [LOT_PRICE],
            [],
        ]);
        expect(await world.coins()).toEqual({ total: COINS_FOR_TWO, reserved: 2 * LOT_PRICE });
    });

    it("Should bid with the coins of an auction it lost", async () => {
        await joinThreeAuctions();
        world.market.auctions.rivalBids(LOT_ID, 1_300);
        await world.pass(SECOND);
        world.market.auctions.rivalBids(THIRD_LOT_ID, 1_100);
        world.market.auctions.list(skinLot({ depositId: THIRD_LOT_ID + 1, assetId: "32000000004" }));
        await world.pass(SECOND);

        expect(world.bidsOn(THIRD_LOT_ID + 1)).toEqual([LOT_PRICE]);
    });

    it("Should hold each win until its own purchase settles", async () => {
        await joinThreeAuctions();
        await world.pass(6 * MINUTE);
        expect(await world.availableCoins()).toBe(COINS_FOR_TWO - 2 * LOT_PRICE);

        world.market.purchases.sellerSends(LOT_ID);
        world.market.purchases.completes(LOT_ID);
        world.market.purchases.fails(SECOND_LOT_ID);
        await world.pass(6 * MINUTE);

        expect(await world.coins()).toEqual({ total: COINS_FOR_TWO - LOT_PRICE, reserved: 0 });
    });
});
