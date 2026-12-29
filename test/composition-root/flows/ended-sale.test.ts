import { SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { ownItem, SALE_TIME, sellItem, sentOffers } from "./__builders__/selling.builder";

const { CANCELED } = STEAM_OFFER_STATE;
const TIMED_OUT = 9;
const TRADES_CALL = /user\/trades$/;
const LIMIT_BEFORE_END = 3 * MINUTE;
const LIMIT = 20 * MINUTE;
const COARSE_STEP = 10 * SECOND;

let world: LiveWorld;

const sale = () => world.market.deposits.salesOf(world.account)[0];
const offerStates = () => sentOffers(world).map(({ state }) => state);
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
});
