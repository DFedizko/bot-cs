import { SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import {
    steamNoConnection,
    steamNoInternet,
} from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import {
    buyerAccepts,
    LISTING_PRICE,
    listItem,
    offeredAssets,
    openOffers,
    ownItem,
    rightOffer,
    SALE_TIME,
    saleRecord,
    sellItem,
    sentOffers,
} from "./__builders__/selling.builder";

const { CANCELED } = STEAM_OFFER_STATE;
const ANY_STEP = /./;
const SEND = /^send$/;
const OUTAGE = 10 * MINUTE;
const TIMED_OUT = 9;

let world: LiveWorld;

const expectSoldOnce = async (id: number) => {
    expect(offeredAssets(world)).toEqual([rightOffer()]);
    expect(openOffers(world)).toHaveLength(1);
    expect(world.market.deposits.markedAsSent).toEqual([id]);
    buyerAccepts(world, id);
    await world.pass(2 * MINUTE);
    expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
};

describe("Sale that Steam or a reversal puts at risk", () => {
    describe("Sale while the Steam client has no connection", () => {
        beforeEach(async () => {
            world = await LiveWorld.open();
            ownItem(world);
        });

        afterEach(() => world.close());

        it("Should send once when the connection comes back before the deadline", async () => {
            world.steam.loseConnectionOf(OUR_STEAM_ID, OUTAGE);
            const id = await sellItem(world);
            await world.pass(OUTAGE);
            expect(sentOffers(world)).toEqual([]);
            await world.pass(SALE_TIME);

            await expectSoldOnce(id);
        });

        it("Should send once when late, repeated and reversed messages come as Steam is back", async () => {
            const id = await listItem(world);
            world.steam.loseConnectionOf(OUR_STEAM_ID, OUTAGE);
            world.account.socket.holdEvents();
            world.market.deposits.buyerBuys(id, world.buyer);
            await world.pass(OUTAGE);
            world.account.socket.releaseEvents((held) => [...held, ...held].toReversed());
            await world.pass(SALE_TIME);

            await expectSoldOnce(id);
        });

        it("Should send once when there was no internet for a while", async () => {
            world.steam.failures.failFor(OUTAGE, ANY_STEP, steamNoInternet());
            const id = await sellItem(world);
            await world.pass(OUTAGE + SALE_TIME);

            await expectSoldOnce(id);
        });

        it("Should not send again when the connection is lost right after Steam took the offer", async () => {
            world.steam.failures.loseReplyOf(SEND, steamNoConnection());
            const id = await sellItem(world);
            await world.pass(5 * SECOND);
            world.steam.loseConnectionOf(OUR_STEAM_ID, OUTAGE);
            await world.pass(OUTAGE + SALE_TIME);

            await expectSoldOnce(id);
        });

        it("Should follow the offer again when the connection is lost while the buyer decides", async () => {
            const id = await sellItem(world);
            await world.pass(SALE_TIME);
            world.steam.loseConnectionOf(OUR_STEAM_ID, OUTAGE);
            await world.pass(OUTAGE + SALE_TIME);

            await expectSoldOnce(id);
        });

        it("Should alert soon, and never send after the deadline, when the connection does not come back", async () => {
            world.steam.loseConnectionOf(OUR_STEAM_ID, DAY);
            const id = await sellItem(world);
            await world.pass(MINUTE);
            expect(world.alerts().map(({ event }) => event)).toContain(SALE_LOG_EVENTS.OFFER_NOT_SENT);

            await world.pass(DAY + HOUR, MINUTE);

            expect(world.market.deposits.salesOf(world.account)[0].status).toBe(TIMED_OUT);
            expect([sentOffers(world), world.market.deposits.markedAsSent]).toEqual([[], []]);
            expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.TRADABLE);
            expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
            expect(world.steam.itemsOf(OUR_STEAM_ID)).toHaveLength(1);
        });

        it("Should cancel the open offer once Steam is back when the sale ended during the outage", async () => {
            const id = await sellItem(world);
            await world.pass(SALE_TIME);
            world.steam.loseConnectionOf(OUR_STEAM_ID, OUTAGE);
            world.market.deposits.buyerCancels(id);
            await world.pass(OUTAGE + 2 * MINUTE);

            expect(sentOffers(world).map(({ state }) => state)).toEqual([CANCELED]);
            expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
        });
    });

    describe("Sale reversed during the trade protection", () => {
        beforeEach(async () => {
            world = await LiveWorld.open();
            ownItem(world);
        });

        afterEach(() => world.close());

        it("Should end as reversed when the reversal is told before the protection, twice each", async () => {
            const id = await sellItem(world);
            await world.pass(SALE_TIME);
            world.account.socket.holdEvents();
            buyerAccepts(world, id);
            await world.pass(10 * SECOND);
            world.market.deposits.reverse(id);
            world.account.socket.releaseEvents((held) => [...held, ...held].toReversed());
            await world.pass(20 * MINUTE);

            expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSED);
            expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
            expect(offeredAssets(world)).toEqual([rightOffer()]);
        });

        it("Should never count the coins of a reversed sale, however often it is told", async () => {
            const id = await sellItem(world);
            await world.pass(SALE_TIME);
            buyerAccepts(world, id);
            await world.pass(3 * DAY, HOUR);
            expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
            world.account.socket.holdEvents();
            world.market.deposits.reverse(id);
            world.account.socket.releaseEvents((held) => [...held, ...held]);
            await world.pass(5 * DAY, HOUR);

            expect(await saleRecord(world, id)).toMatchObject({
                status: TradeRecordStatus.REVERSED,
                saleCents: LISTING_PRICE,
                creditedCents: null,
            });
            expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
            expect(world.alerts()).toHaveLength(1);
            expect(offeredAssets(world)).toEqual([rightOffer()]);
        });
    });
});
