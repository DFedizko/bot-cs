import { SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { networkDown } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID } from "./__builders__/live-world.builder";
import {
    buyerAccepts,
    LISTING_PRICE,
    offeredAssets,
    ownItem,
    rightOffer,
    SALE_TIME,
    saleRecord,
    sellItem,
    sentOffers,
} from "./__builders__/selling.builder";

const { CANCELED, ACTIVE } = STEAM_OFFER_STATE;
const ANY_CALL = /./;
const TWO_MISSES = 5 * MINUTE;

let world: LiveWorld;
let id: number;

const offerStates = () => sentOffers(world).map(({ state }) => state);

describe("Sale without news from CSGOEmpire", () => {
    describe("Connection to CSGOEmpire lost during a sale", () => {
        beforeEach(async () => {
            world = await LiveWorld.open();
            ownItem(world);
            id = await sellItem(world);
        });

        afterEach(() => world.close());

        it("Should send the item and follow it to the protection without one live message", async () => {
            world.account.socket.disconnect();
            await world.pass(SALE_TIME);
            expect(offeredAssets(world)).toEqual([rightOffer()]);
            buyerAccepts(world, id);
            await world.pass(20 * MINUTE);

            expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
            expect([world.steam.itemsOf(OUR_STEAM_ID), world.alerts()]).toEqual([[], []]);
        });

        it("Should cancel the offer, and never let it be accepted, when it missed the buyer's cancel", async () => {
            await world.pass(SALE_TIME);
            world.account.socket.disconnect();
            world.market.deposits.buyerCancels(id);
            await world.pass(TWO_MISSES);

            expect(offerStates()).toEqual([CANCELED]);
            expect(world.events(SALE_LOG_EVENTS.OFFER_CANCELLED)).toHaveLength(1);
            expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.TRADABLE);
            expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
        });

        it("Should sell once when every message of the sale comes at the end, twice and in the opposite order", async () => {
            world.account.socket.holdEvents();
            await world.pass(SALE_TIME);
            buyerAccepts(world, id);
            world.account.socket.releaseEvents((held) => [...held, ...held].toReversed());
            await world.pass(20 * MINUTE);

            expect(offeredAssets(world)).toEqual([rightOffer()]);
            expect(world.market.deposits.markedAsSent).toEqual([id]);
            expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
            expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
            expect(world.alerts()).toEqual([]);
        });

        it("Should send once after a time without internet, when the sale is still open", async () => {
            world.account.socket.disconnect();
            world.market.failures.failFor(10 * MINUTE, ANY_CALL, networkDown());
            await world.pass(9 * MINUTE);
            expect(sentOffers(world)).toEqual([]);
            await world.pass(MINUTE);
            world.account.socket.connect();
            await world.pass(SALE_TIME);

            expect(offeredAssets(world)).toEqual([rightOffer()]);
            expect(offerStates()).toEqual([ACTIVE]);
            expect(world.market.deposits.markedAsSent).toEqual([id]);
        });

        describe("When the buyer cancelled during a time without internet", () => {
            beforeEach(async () => {
                world.account.socket.disconnect();
                world.market.failures.failFor(10 * MINUTE, ANY_CALL, networkDown());
                await world.pass(5 * MINUTE);
                world.market.deposits.buyerCancels(id);
                await world.pass(5 * MINUTE);
                world.account.socket.connect();
                await world.pass(SALE_TIME);
            });

            it("Should send nothing", () => {
                expect(sentOffers(world)).toEqual([]);
                expect(world.market.deposits.markedAsSent).toEqual([]);
            });

            it("Should record that the item is ours to sell again", async () => {
                expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.TRADABLE);
            });
        });

        it("Should record the coins it was paid while it heard nothing", async () => {
            await world.pass(SALE_TIME);
            buyerAccepts(world, id);
            await world.pass(MINUTE);
            world.account.socket.disconnect();
            await world.pass(7 * DAY + 3 * HOUR, HOUR);
            await world.pass(20 * MINUTE);

            expect(await saleRecord(world, id)).toMatchObject({
                status: TradeRecordStatus.CREDITED,
                creditedCents: LISTING_PRICE,
            });
            expect(await world.coins()).toEqual({ total: 10_000 + LISTING_PRICE, reserved: 0 });
            expect(offeredAssets(world)).toEqual([rightOffer()]);
        });
    });

    describe("Connection to CSGOEmpire lost while an item is listed", () => {
        beforeEach(async () => {
            world = await LiveWorld.open();
            ownItem(world);
            world.account.socket.disconnect();
            id = await sellItem(world);
            await world.pass(MINUTE);
            world.account.socket.connect();
            await world.pass(SALE_TIME);
        });

        afterEach(() => world.close());

        it("Should deliver the item once", () => {
            expect(offeredAssets(world)).toEqual([rightOffer()]);
            expect(world.market.deposits.markedAsSent).toEqual([id]);
        });

        it("Should record the sale", async () => {
            expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.SOLD);
        });
    });
});
