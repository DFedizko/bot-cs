import { SALE_ALERT, SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { steamSocketClosed } from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { CsgDepositsFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-deposits.fake";
import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";
import { HOUR, LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { ActivityPage } from "./__builders__/activity-page.builder";
import { buyerAccepts, ownItem, SALE_TIME, sellItem, sentOffers } from "./__builders__/selling.builder";

const { ACCEPTED, ACTIVE, CANCELED } = STEAM_OFFER_STATE;
const { PENALTY_DELAY_MS } = CsgDepositsFake;
const COMPLETED = 13;
const CANCELLED = 8;
const TRADES_CALL = /user\/trades$/;
const CANCEL_CALL = /^decline$/;
const LIMIT_BEFORE_END = 3 * MINUTE;
const LIMIT = 20 * MINUTE;
const COARSE_STEP = 10 * SECOND;
const FEW_SECONDS = 7 * SECOND;

let world: LiveWorld;

const sale = () => world.market.deposits.salesOf(world.account)[0];
const offerStates = () => sentOffers(world).map(({ state }) => state);
const saleAlerts = () => world.alerts().filter(({ fields }) => fields.alert === SALE_ALERT);
const sellAndWait = async () => {
    await sellItem(world);
    await world.pass(SALE_TIME);
};
const passUntil = (time: number, stepMs = SECOND) => world.pass(time - Date.now(), stepMs);
const passUntilAlmostTheDeadline = async () => {
    await passUntil(sale().deadline - LIMIT_BEFORE_END, MINUTE);
    await passUntil(sale().deadline - MINUTE, COARSE_STEP);
    await passUntil(sale().deadline - SECOND);
};
const passUntilCompleted = async () => {
    await passUntilAlmostTheDeadline();
    await world.pass(PENALTY_DELAY_MS + SECOND);
};
const expectCancelledWithOneAlert = () => {
    expect(sale().status).toBe(COMPLETED);
    expect(offerStates()).toEqual([CANCELED]);
    expect(saleAlerts().map(({ event, fields }) => [event, fields.reason])).toEqual([
        [SALE_LOG_EVENTS.OFFER_CANCELLED, SaleCancellationReason.BUYER_DID_NOT_ACCEPT],
    ]);
};

describe("Sale whose buyer never accepts the Steam offer", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        world.market.deposits.unacceptedEnding = "penalized";
        ownItem(world);
        await sellAndWait();
    });

    afterEach(() => world.close());

    it("Should keep the offer open until the marketplace ends the sale after the deadline", async () => {
        await passUntilAlmostTheDeadline();
        await world.pass(PENALTY_DELAY_MS - SECOND);

        expect(offerStates()).toEqual([ACTIVE]);
    });

    it("Should cancel the offer and tell the owner once, also when the messages repeat and support cancels", async () => {
        await passUntilAlmostTheDeadline();
        world.account.socket.holdEvents();
        await world.pass(PENALTY_DELAY_MS + SECOND);
        world.account.socket.releaseEvents((held) => [...held, ...held]);
        await world.pass(SECOND);
        expectCancelledWithOneAlert();

        world.market.deposits.supportCancels(sale().id);
        await world.pass(LIMIT, MINUTE);

        expect(sale().status).toBe(CANCELLED);
        expect(offerStates()).toEqual([CANCELED]);
        expect(saleAlerts()).toHaveLength(1);
    });

    it("Should cancel within seconds when the live message is lost", async () => {
        await passUntilAlmostTheDeadline();
        world.account.socket.holdEvents();
        await world.pass(PENALTY_DELAY_MS + FEW_SECONDS);

        expectCancelledWithOneAlert();
    });

    it("Should cancel within seconds while the marketplace limits us", async () => {
        await passUntil(sale().deadline - LIMIT_BEFORE_END, MINUTE);
        world.market.failures.failFor(LIMIT, TRADES_CALL, rateLimited());
        await passUntilCompleted();

        expectCancelledWithOneAlert();
    });

    it("Should cancel during a limit within seconds of Steam failing the first cancel", async () => {
        await passUntil(sale().deadline - LIMIT_BEFORE_END, MINUTE);
        world.market.failures.failFor(LIMIT, TRADES_CALL, rateLimited());
        world.steam.failures.failNext(CANCEL_CALL, steamSocketClosed());
        await passUntilCompleted();
        await world.pass(FEW_SECONDS);

        expect(offerStates()).toEqual([CANCELED]);
    });

    it("Should still tell the owner to ask support when Steam cancels but its answer is lost", async () => {
        await passUntilAlmostTheDeadline();
        world.steam.failures.loseReplyOf(CANCEL_CALL, steamSocketClosed());
        await world.pass(PENALTY_DELAY_MS + FEW_SECONDS);

        expect(offerStates()).toEqual([CANCELED]);
        expect(saleAlerts().at(-1)?.fields.reason).toBe(SaleCancellationReason.BUYER_DID_NOT_ACCEPT);
    });

    it("Should cancel when the bot restarts before the deadline", async () => {
        await passUntil(sale().deadline - LIMIT_BEFORE_END, MINUTE);
        await world.restart();
        await passUntilCompleted();

        expectCancelledWithOneAlert();
    });

    it("Should cancel at the start when the sale ended while the bot was down", async () => {
        await passUntilAlmostTheDeadline();
        await world.restart(MINUTE);
        await world.pass(SECOND);

        expectCancelledWithOneAlert();
    });

    it("Should announce the offer as accepted, and cancel nothing, when the buyer accepts just before", async () => {
        await passUntilAlmostTheDeadline();
        await world.pass(PENALTY_DELAY_MS - 2 * SECOND);
        world.steam.accept(sentOffers(world)[0]);
        await world.pass(MINUTE);

        expect(offerStates()).toEqual([ACCEPTED]);
        expect(world.events(SALE_LOG_EVENTS.OFFER_ACCEPTED)).toHaveLength(1);
        expect(world.steam.calls.filter((call) => CANCEL_CALL.test(call))).toEqual([]);
        expect(saleAlerts()).toEqual([]);
    });

    it("Should change nothing of an accepted sale, even after the deadline", async () => {
        const { deadline } = sale();
        buyerAccepts(world, sale().id);
        await passUntil(deadline + HOUR, 10 * MINUTE);

        expect(sale().status).toBe(COMPLETED);
        expect(offerStates()).toEqual([ACCEPTED]);
        expect(world.events(SALE_LOG_EVENTS.OFFER_ACCEPTED)).toHaveLength(1);
        expect(saleAlerts()).toEqual([]);
    });

    it("Should wait for the deadline when the marketplace completes the sale before it", async () => {
        world.market.deposits.buyerReceives(sale().id);
        await passUntilAlmostTheDeadline();
        expect(offerStates()).toEqual([ACTIVE]);

        await world.pass(FEW_SECONDS);

        expectCancelledWithOneAlert();
    });

    it("Should show the sale's offer as cancelled, and no longer held, on the activity page", async () => {
        await passUntilAlmostTheDeadline();
        world.steam.failures.failNext(CANCEL_CALL, steamSocketClosed());
        await world.pass(PENALTY_DELAY_MS + FEW_SECONDS);

        const { state } = await ActivityPage.open(world);

        expect(state.entries.at(-1)).toMatchObject({ kind: "sale_offer_cancelled" });
        expect(state.skins).toEqual([]);
        expect(state.finished).toMatchObject([{ result: "listing_cancelled" }]);
    });
});
