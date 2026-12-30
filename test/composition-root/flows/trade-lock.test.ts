import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_RECORD_EVENTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import {
    rateLimited,
    serverError,
} from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import { LOT_ID, skinLot } from "./__builders__/lots.builder";
import { buyNow, sellerSends, statusOf } from "./__builders__/receiving.builder";
import { listItem, showInInventory } from "./__builders__/selling.builder";

const NEXT_RUN = 11 * MINUTE;
const RECEIVED_WITHIN = 2 * MINUTE;
const LOCK_ENDS_AT = Date.parse("2026-12-27T13:10:00Z");
const HISTORY = /^GET \/user\/transactions/;
const ACTIVE_TRADES = /^GET \/trading\/user\/trades$/;
const UNLOCKED = "trade_record.unlocked";

let world: LiveWorld;

const receiveItem = async (): Promise<void> => {
    await buyNow(world, skinLot());
    sellerSends(world, skinLot());
    await world.pass(RECEIVED_WITHIN);
};
const passUntil = (time: number): Promise<void> =>
    [HOUR, MINUTE, SECOND].reduce<Promise<void>>(async (previous, step) => {
        await previous;
        await world.pass(Math.floor((time - Date.now()) / step) * step, step);
    }, Promise.resolve());
const unlockDates = async () =>
    (await world.bot.get(TRADE_RECORD_EVENTS_DAO).readAll())
        .filter(({ eventType }) => eventType === UNLOCKED)
        .map(({ occurredAt }) => occurredAt);
const outcome = async () => ({ status: await statusOf(world, skinLot()), unlocks: await unlockDates() });

describe("Trade lock of a bought item", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
    });

    afterEach(() => world.close());

    it("Should read when the lock ends and make the item tradable at that very moment", async () => {
        await receiveItem();
        await world.pass(NEXT_RUN);
        expect(await world.recordOf(LOT_ID)).toMatchObject({ tradeLockEndsAt: LOCK_ENDS_AT });
        await passUntil(LOCK_ENDS_AT - 2 * SECOND);
        expect(await statusOf(world, skinLot())).toBe(TradeRecordStatus.TRADE_LOCKED);

        await world.pass(4 * SECOND);

        expect(await outcome()).toEqual({ status: TradeRecordStatus.TRADABLE, unlocks: [LOCK_ENDS_AT] });
    });

    it("Should read the active trades only once per run, before and after it knows the lock's end", async () => {
        const askSpy = jest.spyOn(world.bot.get(CSG_TRADE_HISTORY_HTTP), "getActiveTrades");
        const runsBefore = world.events(TRADE_RECORD_LOG_EVENTS.RECONCILED).length;
        await receiveItem();

        await world.pass(HOUR);

        const runs = world.events(TRADE_RECORD_LOG_EVENTS.RECONCILED).length - runsBefore;
        expect(runs).toBeGreaterThan(1);
        expect(askSpy).toHaveBeenCalledTimes(runs);
    });

    it.each([
        { failure: "a 429", error: rateLimited },
        { failure: "a server error", error: serverError },
    ])("Should get the date on a later run when the first reading meets $failure", async ({ error }) => {
        await receiveItem();
        world.market.failures.failFor(NEXT_RUN, ACTIVE_TRADES, error());
        await world.pass(NEXT_RUN);
        expect(await world.recordOf(LOT_ID)).toMatchObject({ tradeLockEndsAt: null });

        await world.pass(NEXT_RUN);

        expect(await world.recordOf(LOT_ID)).toMatchObject({ tradeLockEndsAt: LOCK_ENDS_AT });
        expect(world.events(TRADE_RECORD_LOG_EVENTS.ACTIVE_TRADES_FAILED)).toHaveLength(1);
    });

    it("Should unlock at startup what ended while the bot was off, even when CSGOEmpire's history fails", async () => {
        await receiveItem();
        await world.pass(NEXT_RUN);
        await passUntil(LOCK_ENDS_AT - HOUR);
        world.market.failures.failFor(DAY, HISTORY, serverError());

        await world.restart(2 * HOUR);

        expect(await outcome()).toEqual({ status: TradeRecordStatus.TRADABLE, unlocks: [LOCK_ENDS_AT] });
    });

    it.each([
        { when: "just before", listedAt: LOCK_ENDS_AT - 2 * SECOND },
        { when: "right at", listedAt: LOCK_ENDS_AT },
    ])("Should unlock only once an item listed $when the lock's end", async ({ listedAt }) => {
        await receiveItem();
        await world.pass(NEXT_RUN);
        showInInventory(world, String(world.steam.itemsOf(OUR_STEAM_ID)[0].assetid));
        await passUntil(listedAt);

        await listItem(world);
        await world.pass(NEXT_RUN);

        const { status, unlocks } = await outcome();
        expect({ status, unlocks: unlocks.length }).toEqual({ status: TradeRecordStatus.LISTED, unlocks: 1 });
        expect(world.events(TRADE_RECORD_LOG_EVENTS.FACT_FAILED)).toEqual([]);
    });
});
