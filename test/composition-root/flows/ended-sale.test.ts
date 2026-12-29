import { SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { steamSocketClosed } from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TRADE_RECORD_FAILED_EVENTS_DAO } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { ownItem, SALE_TIME, saleRecord, sellItem, sentOffers } from "./__builders__/selling.builder";

const { ACCEPTED, CANCELED } = STEAM_OFFER_STATE;
const TIMED_OUT = 9;
const TRADES_CALL = /user\/trades$/;
const SEND = "send";
const CANCEL = "decline";
const CANCEL_CALL = /^decline$/;
const LIMIT_BEFORE_END = 3 * MINUTE;
const LIMIT = 20 * MINUTE;
const COARSE_STEP = 10 * SECOND;

let world: LiveWorld;

const sale = () => world.market.deposits.salesOf(world.account)[0];
const offerStates = () => sentOffers(world).map(({ state }) => state);
const callsOf = (step: string) => world.steam.calls.filter((call) => call === step).length;
const passUntilTheEnd = async () => {
    await sellItem(world);
    await world.pass(SALE_TIME);
    await world.pass(sale().deadline - LIMIT_BEFORE_END - Date.now(), COARSE_STEP);
    world.market.failures.failFor(LIMIT, TRADES_CALL, rateLimited());
    await world.pass(sale().deadline - SECOND - Date.now());
};

describe("Sale that ends while the marketplace limits us", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        ownItem(world);
        await passUntilTheEnd();
    });

    afterEach(() => world.close());

    it("Should cancel the offer within seconds of the timeout", async () => {
        await world.pass(3 * SECOND);

        expect(sale().status).toBe(TIMED_OUT);
        expect(world.events(SALE_LOG_EVENTS.CHECK_FAILED).length).toBeGreaterThan(0);
        expect(offerStates()).toEqual([CANCELED]);
    });

    it("Should cancel on the next pass, still during the limit, when Steam fails the first cancel", async () => {
        world.steam.failures.failNext(CANCEL_CALL, steamSocketClosed());
        await world.pass(MINUTE + 3 * SECOND);

        expect(offerStates()).toEqual([CANCELED]);
        expect(callsOf(CANCEL)).toBe(2);
    });

    it("Should alert, and send or cancel nothing more, when the buyer accepts before the cancel", async () => {
        world.steam.failures.failNext(CANCEL_CALL, steamSocketClosed());
        await world.pass(3 * SECOND);
        world.steam.accept(sentOffers(world)[0]);
        await world.pass(LIMIT);

        expect(offerStates()).toEqual([ACCEPTED]);
        expect(world.events(SALE_LOG_EVENTS.ACCEPTED_AFTER_TRADE_ENDED)).toHaveLength(1);
        expect([callsOf(SEND), callsOf(CANCEL)]).toEqual([1, 1]);
    });

    it("Should record the item as disputed when the buyer accepts before the cancel", async () => {
        world.steam.failures.failNext(CANCEL_CALL, steamSocketClosed());
        await world.pass(3 * SECOND);
        const acceptedAt = Math.floor(Date.now() / SECOND) * SECOND;
        world.steam.accept(sentOffers(world)[0]);
        await world.pass(LIMIT);

        expect(await saleRecord(world, sale().id)).toMatchObject({
            status: TradeRecordStatus.DISPUTED,
            deliveredAt: acceptedAt,
        });
        expect(await world.bot.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved()).toEqual([]);
    });
});
