import { MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import type { CsgEvent } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";
import { sellerSends, statusOf } from "./__builders__/receiving.builder";
import {
    buyerAccepts,
    LISTING_PRICE,
    listItem,
    offeredAssets,
    ownItem,
    rightOffer,
    SALE_TIME,
    saleRecord,
    SOLD_ASSET,
} from "./__builders__/selling.builder";

const { ACCEPTED } = STEAM_OFFER_STATE;
const BEFORE_ACCOUNT_SYNC = MINUTE;
const WITHOUT_THE_WIN = { total: 10_000 - LOT_PRICE, reserved: 0 };
const AUCTION_AND_LATE_PURCHASE = 6 * MINUTE;
const ARRIVALS: [string, (held: CsgEvent[]) => CsgEvent[]][] = [
    ["in order", (held) => held],
    ["twice and in the opposite order", (held) => [...held, ...held].toReversed()],
];

let world: LiveWorld;
let saleId: number;

const winWhileSelling = async (): Promise<void> => {
    world.market.auctions.list(skinLot());
    world.market.deposits.buyerBuys(saleId, world.buyer);
    await world.pass(AUCTION_AND_LATE_PURCHASE);
};

describe("Win and sale at the same time", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        world.market.auctions.purchaseAppearsMs = BEFORE_ACCOUNT_SYNC;
        ownItem(world);
        await world.wants(MARKET_NAME, 1_200);
        saleId = await listItem(world);
    });

    afterEach(() => world.close());

    it.each(ARRIVALS)(
        "Should send the sold item and receive the won one, with late messages %s",
        async (_, arrange) => {
            world.market.auctions.list(skinLot());
            await world.pass(SECOND);
            world.account.socket.holdEvents();
            world.market.deposits.buyerBuys(saleId, world.buyer);
            await world.pass(AUCTION_AND_LATE_PURCHASE);
            const received = sellerSends(world, skinLot());
            buyerAccepts(world, saleId);
            await world.pass(10 * SECOND);
            world.account.socket.releaseEvents(arrange);
            await world.pass(BEFORE_ACCOUNT_SYNC);
            expect(await world.coins()).toEqual(WITHOUT_THE_WIN);
            await world.pass(SALE_TIME);

            expect(offeredAssets(world)).toEqual([rightOffer()]);
            expect(received.state).toBe(ACCEPTED);
            expect(world.steam.itemsOf(OUR_STEAM_ID)).toHaveLength(1);
            expect(world.steam.itemsOf(OUR_STEAM_ID)).not.toContainEqual(
                expect.objectContaining({ assetid: SOLD_ASSET }),
            );
            expect((await saleRecord(world, saleId))?.status).toBe(TradeRecordStatus.REVERSIBLE);
            expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
            expect(world.alerts()).toEqual([]);
        },
    );

    it("Should end with the coins of the sale and without the coins of the win", async () => {
        await winWhileSelling();
        sellerSends(world, skinLot());
        buyerAccepts(world, saleId);
        await world.pass(SALE_TIME);
        await world.pass(7 * DAY + HOUR, HOUR);

        expect(await saleRecord(world, saleId)).toMatchObject({
            status: TradeRecordStatus.CREDITED,
            creditedCents: LISTING_PRICE,
        });
        expect(await world.coins()).toEqual({ total: 10_000 - LOT_PRICE + LISTING_PRICE, reserved: 0 });
    });

    it("Should give back only the coins of the win when its seller fails during the sale", async () => {
        await winWhileSelling();
        world.market.purchases.fails(LOT_ID);
        buyerAccepts(world, saleId);
        await world.pass(BEFORE_ACCOUNT_SYNC);
        expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
        await world.pass(SALE_TIME);

        expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.CANCELLED);
        expect((await saleRecord(world, saleId))?.status).toBe(TradeRecordStatus.REVERSIBLE);
        expect(offeredAssets(world)).toEqual([rightOffer()]);
    });

    it("Should finish both after a restart in the middle", async () => {
        await winWhileSelling();
        await world.restart(10 * SECOND);
        const received = sellerSends(world, skinLot());
        buyerAccepts(world, saleId);
        await world.pass(BEFORE_ACCOUNT_SYNC);
        expect(await world.coins()).toEqual(WITHOUT_THE_WIN);
        await world.pass(SALE_TIME);

        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect(received.state).toBe(ACCEPTED);
    });
});
