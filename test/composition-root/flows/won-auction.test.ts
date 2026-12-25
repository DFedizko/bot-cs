import { MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { DAY, HOUR, LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";

const AUCTION_AND_LATE_PURCHASE = 6 * MINUTE;

let world: LiveWorld;

const winAuction = async () => {
    await world.wants(MARKET_NAME, 1_200);
    world.market.auctions.list(skinLot());
    await world.pass(AUCTION_AND_LATE_PURCHASE);
};

describe("Won auction", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should record the win although the marketplace shows the purchase two minutes after the end", async () => {
        await winAuction();
        world.market.purchases.sellerSends(LOT_ID);
        await world.pass(15 * MINUTE);

        expect(await world.recordOf(LOT_ID)).toMatchObject({
            purchaseCents: LOT_PRICE,
            status: TradeRecordStatus.RECEIVING,
        });
    });

    it("Should record the win when the marketplace shows the purchase half an hour late", async () => {
        world.market.auctions.purchaseAppearsMs = 30 * MINUTE;
        await winAuction();
        await world.pass(HOUR, 10 * SECOND);

        expect(await world.recordOf(LOT_ID)).toMatchObject({
            purchaseCents: LOT_PRICE,
            status: TradeRecordStatus.RECEIVING,
        });
    });

    it("Should never count the coins of a win as free, before or after the purchase completes", async () => {
        await winAuction();
        expect(await world.availableCoins()).toBe(9_000);

        world.market.purchases.sellerSends(LOT_ID);
        world.market.purchases.completes(LOT_ID);
        await world.pass(SECOND);

        expect(await world.coins()).toEqual({ total: 9_000, reserved: 0 });
    });

    it.each(["Canceled", "The sender failed the trade and was penalized."])(
        "Should free the coins and record the purchase as cancelled when it ends with: %s",
        async (message) => {
            await winAuction();
            world.market.purchases.fails(LOT_ID, message);
            await world.pass(15 * MINUTE);

            expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
            expect((await world.recordOf(LOT_ID))?.status).toBe(TradeRecordStatus.CANCELLED);
        },
    );

    it("Should not repeat a purchase that is reported as ended again days after a restart", async () => {
        await winAuction();
        world.market.purchases.sellerSends(LOT_ID);
        world.market.purchases.completes(LOT_ID, "Completed by trading automation");
        await world.pass(DAY, HOUR);
        const recorded = await world.recordOf(LOT_ID);
        const coins = await world.coins();

        await world.restart();
        world.market.purchases.repeatEndings(world.account);
        await world.pass(MINUTE);

        expect(await world.recordOf(LOT_ID)).toEqual(recorded);
        expect(await world.coins()).toEqual(coins);
    });
});
