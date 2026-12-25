import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    rateLimited,
    serverError,
} from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { DAY, HOUR, LiveWorld, MINUTE, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, ourItems, sellerSends, statusOf } from "./__builders__/receiving.builder";

const RECEIVED = /received$/;
const PAUSE_MS = 45 * SECOND;

let world: LiveWorld;

const accepts = () => world.steam.calls.filter((step) => step === "accept").length;
const callTimes = () => world.http.calls.filter(({ call }) => RECEIVED.test(call)).map(({ at }) => at);
const pausesBetweenRetries = () => {
    const [, ...retries] = callTimes();
    return retries.slice(1).map((at, index) => at - retries[index]);
};

describe("Telling the marketplace again that the item arrived", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it.each([
        { failure: "is down", error: serverError },
        { failure: "limits our requests", error: rateLimited },
    ])("Should pause between its retries until it works when the marketplace $failure", async ({ error }) => {
        await buyNow(world, skinLot());
        world.market.failures.failFor(8 * MINUTE, RECEIVED, error());
        sellerSends(world, skinLot());
        await world.pass(HOUR);

        expect(world.market.purchases.receipts).toHaveLength(1);
        expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
        expect(Math.min(...pausesBetweenRetries())).toBeGreaterThanOrEqual(PAUSE_MS);
        expect([accepts(), world.market.purchases.disputes, world.alerts()]).toEqual([1, [], []]);
    });

    it("Should stop at the deadline and alert once when it never works", async () => {
        await buyNow(world, skinLot());
        world.market.failures.failFor(DAY, RECEIVED, serverError());
        sellerSends(world, skinLot());
        await world.pass(HOUR);
        const tries = callTimes().length;

        await world.pass(HOUR);

        expect(callTimes()).toHaveLength(tries);
        expect(world.alerts().map(({ event }) => event)).toEqual([DELIVERY_LOG_EVENTS.RECEIPT_NOT_TOLD]);
        expect([ourItems(world).length, accepts(), world.market.purchases.disputes]).toEqual([1, 1, []]);
    });

    it("Should stop when the marketplace ends the purchase", async () => {
        await buyNow(world, skinLot());
        world.market.failures.failFor(DAY, RECEIVED, serverError());
        sellerSends(world, skinLot());
        await world.pass(3 * MINUTE);
        world.market.purchases.completes(LOT_ID);
        const tries = callTimes().length;

        await world.pass(HOUR);

        expect(callTimes()).toHaveLength(tries);
        expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
        expect(world.alerts()).toEqual([]);
    });

    it("Should stop and alert once when it missed that the marketplace cancelled the purchase", async () => {
        await buyNow(world, skinLot());
        world.market.failures.failFor(DAY, RECEIVED, serverError());
        sellerSends(world, skinLot());
        await world.pass(2 * MINUTE);
        jest.spyOn(world.account.socket, "receive").mockImplementationOnce(() => {});
        world.market.purchases.fails(LOT_ID);
        const tries = callTimes().length;
        await world.pass(MINUTE);
        const alertsSoon = world.alerts().map(({ event }) => event);
        await world.pass(HOUR);

        expect(callTimes()).toHaveLength(tries);
        expect(alertsSoon).toEqual([DELIVERY_LOG_EVENTS.RECEIPT_NOT_TOLD]);
        expect(world.alerts()).toHaveLength(1);
    });

    it("Should dispute nothing and alert once when the bot restarts before it could tell it", async () => {
        await buyNow(world, skinLot());
        world.market.failures.failFor(3 * MINUTE, RECEIVED, serverError());
        sellerSends(world, skinLot());
        await world.pass(2 * MINUTE);
        await world.restart(2 * MINUTE);
        await world.pass(HOUR);

        expect([accepts(), world.market.purchases.disputes]).toEqual([1, []]);
        expect(world.alerts().map(({ event }) => event)).toEqual([DELIVERY_LOG_EVENTS.DEADLINE_PASSED]);
    });

    it("Should close the trade record after a restart once the marketplace ends the purchase", async () => {
        await buyNow(world, skinLot());
        world.market.failures.failFor(DAY, RECEIVED, serverError());
        sellerSends(world, skinLot());
        await world.pass(2 * MINUTE);
        await world.restart(2 * MINUTE);
        world.market.purchases.completes(LOT_ID);
        await world.pass(HOUR);

        expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.TRADE_LOCKED);
        expect([world.market.purchases.disputes, world.alerts()]).toEqual([[], []]);
    });
});
