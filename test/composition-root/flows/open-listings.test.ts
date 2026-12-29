import { UpdateDepositPriceCommand } from "@/contexts/trading/deposit/application/update-deposit-price/update-deposit-price.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import type { CsgEvent } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import { DAY, HOUR, LiveWorld } from "./__builders__/live-world.builder";
import {
    buyerAccepts,
    cancelListing,
    type ItemForSale,
    LISTING_PRICE,
    listItem,
    offeredAssets,
    ownItem,
    rightOffer,
    SALE_TIME,
    saleRecord,
} from "./__builders__/selling.builder";

const { LISTED, TRADABLE, SOLD, CREDITED } = TradeRecordStatus;
const FIRST_ITEM_ID = 72_000_001;
const FIRST_ASSET = 34_000_000_001;
const LISTINGS = 6;
const SOLD_ONE = 2;
const NEW_PRICE = LISTING_PRICE + 300;
const itemNumber = (index: number): ItemForSale => ({
    itemId: FIRST_ITEM_ID + index,
    assetId: String(FIRST_ASSET + index),
    marketName: `Listed Item ${index}`,
});
const ITEMS = Array.from({ length: LISTINGS }, (_, index) => itemNumber(index));

let world: LiveWorld;
let ids: number[];

const listAll = (): Promise<number[]> =>
    ITEMS.reduce<Promise<number[]>>(
        async (previous, { itemId }) => [...(await previous), await listItem(world, LISTING_PRICE, itemId)],
        Promise.resolve([]),
    );
const changeTheOthersWhileOneSells = async (arrange: (held: CsgEvent[]) => CsgEvent[]): Promise<void> => {
    const [cancelled, repriced, sold, alsoCancelled, recommended] = ids;
    world.account.socket.holdEvents();
    await cancelListing(world, cancelled);
    world.market.deposits.buyerBuys(sold, world.buyer);
    await world.dispatch(new UpdateDepositPriceCommand(ACCOUNT_ID, repriced, NEW_PRICE));
    await cancelListing(world, alsoCancelled);
    world.market.deposits.recommend(recommended, LISTING_PRICE);
    world.account.socket.releaseEvents(arrange);
    await world.pass(SALE_TIME);
};
const records = () => Promise.all(ids.map((id) => saleRecord(world, id)));

describe("Many listings open at once", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        ITEMS.forEach((item) => ownItem(world, item));
        ids = await listAll();
    });

    afterEach(() => world.close());

    it.each<[string, (held: CsgEvent[]) => CsgEvent[]]>([
        ["in order", (held) => held],
        ["twice and in the opposite order", (held) => [...held, ...held].toReversed()],
    ])("Should send only the sold item while the others change, with messages %s", async (_, arrange) => {
        await changeTheOthersWhileOneSells(arrange);

        expect(offeredAssets(world)).toEqual([rightOffer(ITEMS[SOLD_ONE].assetId)]);
        expect(world.market.deposits.markedAsSent).toEqual([ids[SOLD_ONE]]);
        expect((await records()).map((record) => record?.status)).toEqual([
            TRADABLE,
            LISTED,
            SOLD,
            TRADABLE,
            LISTED,
            LISTED,
        ]);
        expect((await records()).map((record) => record?.listedCents)).toEqual([
            LISTING_PRICE,
            NEW_PRICE,
            ...Array.from({ length: LISTINGS - SOLD_ONE }, () => LISTING_PRICE),
        ]);
        expect(world.alerts()).toEqual([]);
    });

    it("Should get only the coins of the sold item while the others stay listed for days", async () => {
        const sold = ids[SOLD_ONE];
        world.market.deposits.buyerBuys(sold, world.buyer);
        await world.pass(SALE_TIME);
        buyerAccepts(world, sold);
        await world.pass(7 * DAY + HOUR, HOUR);

        expect(offeredAssets(world)).toHaveLength(1);
        expect((await records()).map((record) => record?.status)).toEqual(
            ids.map((id) => (id === sold ? CREDITED : LISTED)),
        );
        expect(await world.coins()).toEqual({ total: 10_000 + LISTING_PRICE, reserved: 0 });
        expect([world.alerts(), world.market.requests.refusals]).toEqual([[], 0]);
    });

    it("Should send each of two items sold in the same second once", async () => {
        const [first, second] = ids;
        [first, second].forEach((id) => world.market.deposits.buyerBuys(id, world.buyer));
        await world.pass(SALE_TIME);

        expect(offeredAssets(world)).toEqual([rightOffer(ITEMS[0].assetId), rightOffer(ITEMS[1].assetId)]);
        expect(world.market.deposits.markedAsSent.toSorted()).toEqual([first, second]);
        expect(world.alerts()).toEqual([]);
    });
});
