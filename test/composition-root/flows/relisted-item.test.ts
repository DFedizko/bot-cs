import { SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import type { CsgEvent } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import {
    buyerAccepts,
    cancelListing,
    LISTING_PRICE,
    listItem,
    offeredAssets,
    openOffers,
    ownItem,
    rightOffer,
    SALE_TIME,
    saleRecord,
} from "./__builders__/selling.builder";

const NEW_PRICE = LISTING_PRICE - 100;
const RETRIES = 10 * MINUTE;

type Arrange = (held: CsgEvent[]) => CsgEvent[];

const ONCE_EACH: [string, Arrange][] = [
    ["the cancel first", (held) => held],
    ["the new listing first", (held) => held.toReversed()],
];
const ORDERS: [string, Arrange][] = [
    ...ONCE_EACH,
    ["both twice, the new listing first", (held) => [...held, ...held].toReversed()],
];

let world: LiveWorld;

const listAgainAtOnce = async (arrange: Arrange): Promise<{ cancelled: number; listed: number }> => {
    const cancelled = await listItem(world);
    world.account.socket.holdEvents();
    await cancelListing(world, cancelled);
    const listed = await listItem(world, NEW_PRICE);
    world.account.socket.releaseEvents(arrange);
    await world.pass(RETRIES);
    return { cancelled, listed };
};

const sellWhatWasListedOffline = async (): Promise<number> => {
    const cancelled = await listItem(world);
    world.account.socket.disconnect();
    await cancelListing(world, cancelled);
    const listed = await listItem(world, NEW_PRICE);
    await world.pass(MINUTE);
    world.account.socket.connect();
    await world.pass(MINUTE);
    world.market.deposits.buyerBuys(listed, world.buyer);
    await world.pass(RETRIES);
    return listed;
};

describe("Item listed again right after a cancel", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        ownItem(world);
    });

    afterEach(() => world.close());

    it.each(ORDERS)("Should follow only the new listing when the messages bring %s", async (_, arrange) => {
        const { cancelled, listed } = await listAgainAtOnce(arrange);

        expect(await saleRecord(world, listed)).toMatchObject({
            status: TradeRecordStatus.LISTED,
            listedCents: NEW_PRICE,
        });
        expect(await saleRecord(world, cancelled)).toBeUndefined();
        expect(offeredAssets(world)).toEqual([]);
    });

    it.each(ONCE_EACH)("Should alert nothing when the messages bring %s", async (_, arrange) => {
        await listAgainAtOnce(arrange);

        expect(world.alerts()).toEqual([]);
    });

    it.failing("Should alert nothing when the old cancel comes again after the new listing", async () => {
        await listAgainAtOnce((held) => [...held, held[0]]);

        expect(world.alerts()).toEqual([]);
    });

    it.each(ORDERS)("Should sell the new listing once after the messages brought %s", async (_, arrange) => {
        const { listed } = await listAgainAtOnce(arrange);
        world.market.deposits.buyerBuys(listed, world.buyer);
        await world.pass(SALE_TIME);
        buyerAccepts(world, listed);
        await world.pass(7 * DAY + HOUR, HOUR);

        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect(world.market.deposits.markedAsSent).toEqual([listed]);
        expect(await saleRecord(world, listed)).toMatchObject({
            status: TradeRecordStatus.CREDITED,
            creditedCents: NEW_PRICE,
        });
        expect(await world.coins()).toEqual({ total: 10_000 + NEW_PRICE, reserved: 0 });
        expect(world.steam.itemsOf(OUR_STEAM_ID)).toEqual([]);
    });

    it("Should ignore the old cancel when it comes again during the sale of the new listing", async () => {
        const cancels: CsgEvent[] = [];
        const { listed } = await listAgainAtOnce((held) => {
            cancels.push(held[0]);
            return held;
        });
        world.market.deposits.buyerBuys(listed, world.buyer);
        await world.pass(30 * SECOND);
        cancels.forEach(({ event, payload }) => world.account.socket.receive(event, payload));
        await world.pass(RETRIES);

        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect((await saleRecord(world, listed))?.status).toBe(TradeRecordStatus.SOLD);
    });

    it("Should deliver once an item listed again while the connection was lost", async () => {
        const listed = await sellWhatWasListedOffline();

        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect(world.market.deposits.markedAsSent).toEqual([listed]);
    });

    it.failing("Should record the sale of an item listed again while the connection was lost", async () => {
        const listed = await sellWhatWasListedOffline();

        expect((await saleRecord(world, listed))?.status).toBe(TradeRecordStatus.SOLD);
    });

    describe("When it sells again soon after a buyer cancelled", () => {
        beforeEach(async () => {
            const ended = await listItem(world);
            world.market.deposits.buyerBuys(ended, world.buyer);
            await world.pass(SALE_TIME);
            world.market.deposits.buyerCancels(ended);
            await world.pass(MINUTE);
            const listed = await listItem(world, NEW_PRICE);
            world.market.deposits.buyerBuys(listed, world.buyer);
            await world.pass(SALE_TIME);
        });

        it("Should alert when it does not send the item", () => {
            expect(world.alerts().map(({ event }) => event)).toContain(SALE_LOG_EVENTS.OFFER_NOT_SENT);
        });

        it.failing("Should send the item to the new sale", () => {
            expect(openOffers(world)).toHaveLength(1);
        });
    });
});
