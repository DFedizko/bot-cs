import { MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { BUYER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { steamSocketClosed } from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { serverError } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, LOT_PRICE, skinLot } from "./__builders__/lots.builder";
import { pauseBidding, readPause, resumeBidding } from "./__builders__/pausing.builder";
import { buyNow, ourItems, sellerSends, statusOf } from "./__builders__/receiving.builder";
import {
    buyerAccepts,
    LISTING_PRICE,
    listItem,
    offeredAssets,
    ownItem,
    SALE_TIME,
    saleRecord,
    SOLD_ASSET,
} from "./__builders__/selling.builder";

const ACCEPT = /^accept$/;
const RECEIVED_CALL = /received$/;
const RIVAL_ANSWER = 1_020;
const NEXT_LOT_ID = LOT_ID + 1;
const UNTIL_PURCHASE_SHOWS = 6 * MINUTE;
const ONE_RIGHT_OFFER = [{ to: BUYER_STEAM_ID, gives: [SOLD_ASSET], asks: [] }];
const PAUSES_TABLE = "bidding_pauses";

let world: LiveWorld;

const joinAuction = async (depositId = LOT_ID) => {
    await world.wants(MARKET_NAME, 1_200);
    world.market.auctions.list(skinLot({ depositId }));
    await world.pass(SECOND);
};
const receiveTheWin = async () => {
    const offer = sellerSends(world, skinLot());
    await world.pass(2 * MINUTE);
    return offer;
};
const expectReceived = async () => {
    expect(ourItems(world)).toEqual([MARKET_NAME]);
    expect(world.market.purchases.receipts).toHaveLength(1);
    expect(world.market.purchases.disputes).toEqual([]);
    expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
};
const expectSoldOnce = async (id: number) => {
    expect(offeredAssets(world)).toEqual(ONE_RIGHT_OFFER);
    expect(world.market.deposits.markedAsSent).toEqual([id]);
    expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
};

describe("Deliveries while bidding is paused", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should win an auction it had joined, accept the seller's offer and mark it received", async () => {
        await joinAuction();
        await pauseBidding(world);
        world.market.auctions.rivalBids(LOT_ID);
        await world.pass(UNTIL_PURCHASE_SHOWS);

        const offer = await receiveTheWin();

        expect(offer.state).toBe(STEAM_OFFER_STATE.ACCEPTED);
        expect((await world.recordOf(LOT_ID))?.purchaseCents).toBe(RIVAL_ANSWER);
        await expectReceived();
    });

    it("Should receive the win after a restart in the middle", async () => {
        await joinAuction();
        await pauseBidding(world);
        await world.restart();
        await world.pass(UNTIL_PURCHASE_SHOWS);
        await world.restart();

        await receiveTheWin();

        expect((await readPause(world)).paused).toBe(true);
        await expectReceived();
    });

    it("Should send a sold item, confirm it and follow the offer until the money arrives", async () => {
        ownItem(world);
        const id = await listItem(world);
        await pauseBidding(world);
        world.market.deposits.buyerBuys(id, world.buyer);
        await world.pass(SALE_TIME);

        buyerAccepts(world, id);
        await world.pass(MINUTE);
        await expectSoldOnce(id);
        await world.pass(7 * DAY + HOUR, 10 * MINUTE);

        expect(await saleRecord(world, id)).toMatchObject({
            status: TradeRecordStatus.CREDITED,
            creditedCents: LISTING_PRICE,
        });
        expect(world.steam.itemsOf(OUR_STEAM_ID)).toEqual([]);
    });

    it("Should finish the sale after a restart in the middle", async () => {
        ownItem(world);
        const id = await listItem(world);
        await pauseBidding(world);
        world.market.deposits.buyerBuys(id, world.buyer);
        await world.restart();
        await world.pass(SALE_TIME);
        await world.restart();

        buyerAccepts(world, id);
        await world.pass(SALE_TIME);

        expect((await readPause(world)).paused).toBe(true);
        await expectSoldOnce(id);
    });

    it("Should accept the seller's offer again when the first time fails", async () => {
        await buyNow(world, skinLot());
        await pauseBidding(world);
        world.steam.failures.failNext(ACCEPT, steamSocketClosed());

        const offer = await receiveTheWin();

        expect(offer.state).toBe(STEAM_OFFER_STATE.ACCEPTED);
        expect(world.steam.calls.filter((step) => step === "accept")).toHaveLength(2);
        await expectReceived();
    });

    it("Should tell the marketplace again that an item arrived when the first time fails", async () => {
        await buyNow(world, skinLot());
        await pauseBidding(world);
        world.market.failures.failFor(8 * MINUTE, RECEIVED_CALL, serverError());

        sellerSends(world, skinLot());
        await world.pass(HOUR);

        await expectReceived();
        expect(world.alerts()).toEqual([]);
    });

    it("Should bid on the next item after resuming", async () => {
        await joinAuction();
        await pauseBidding(world);
        await world.pass(UNTIL_PURCHASE_SHOWS);
        await receiveTheWin();

        await resumeBidding(world);
        await joinAuction(NEXT_LOT_ID);

        expect(world.bidsOn(NEXT_LOT_ID)).toEqual([LOT_PRICE]);
    });

    it("Should evaluate nothing but still receive when the saved pause can't be read", async () => {
        await buyNow(world, skinLot());
        world.bot.get(DATABASE).$client.run(`DROP TABLE ${PAUSES_TABLE}`);
        await world.restart();

        await joinAuction(NEXT_LOT_ID);
        await receiveTheWin();

        expect(await readPause(world)).toEqual({ paused: true, since: null });
        expect(world.bidsOn(NEXT_LOT_ID)).toEqual([]);
        await expectReceived();
    });
});
