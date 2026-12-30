import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_LOCK_END_SCHEDULER,
    TRADE_RECONCILIATION_TIMER,
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_EVENTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeReconciliationStartup } from "@/contexts/trade-records/infrastructure/controllers/trade-reconciliation.startup";
import {
    ACCOUNT_ID,
    ASSET_ID,
    DEPOSIT_ID,
    fact,
    LISTED_CENTS,
    PURCHASE_ID,
    TRADE_LOCK_ENDS_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord, lockedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import type { HeldTimerFakeAdapter } from "../../external/scheduling/held-timer.fake-adapter";
import { projectionOf, saved } from "../../application/__builders__/saved-trade-record.builder";

const MINUTE_MS = 60_000;
const NOW_MS = 0;
const HOUR_MS = 60 * MINUTE_MS;

const at = (now: number) => jest.spyOn(container.get(CLOCK), "now").mockReturnValue(now);
const timer = () => container.get(TRADE_RECONCILIATION_TIMER) as HeldTimerFakeAdapter;
const schedule = () => container.get(TRADE_LOCK_END_SCHEDULER).schedule(ACCOUNT_ID);
const runTimer = async () => {
    timer().runNext();
    await container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();
};
const listedJustBefore = (record: TradeRecord): TradeRecord => {
    const listing = { depositId: DEPOSIT_ID, assetId: ASSET_ID, listedCents: LISTED_CENTS, listedReferenceCents: null };
    record.list(fact("listed", TRADE_LOCK_ENDS_AT - 1), listing);
    return record;
};
const statuses = async () => (await projectionOf(container)).map(({ status }) => status);
const unlockDates = async () =>
    (await container.get(TRADE_RECORD_EVENTS_DAO).readAll())
        .filter(({ eventType }) => eventType === "trade_record.unlocked")
        .map(({ occurredAt }) => occurredAt);

let container: Container;

describe("TradeLockEndScheduler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should unlock at once an item whose lock ended while the bot was off, dated at its end", async () => {
        at(TRADE_LOCK_ENDS_AT + HOUR_MS);
        await saved(container, lockedRecord(PURCHASE_ID, TRADE_LOCK_ENDS_AT));

        await schedule();

        expect(timer().delays).toEqual([NOW_MS]);
        await runTimer();
        expect({ statuses: await statuses(), dates: await unlockDates() }).toEqual({
            statuses: [TradeRecordStatus.TRADABLE],
            dates: [TRADE_LOCK_ENDS_AT],
        });
    });

    it("Should wait until the end of a lock that ends before the next run", async () => {
        at(TRADE_LOCK_ENDS_AT - MINUTE_MS);
        await saved(container, lockedRecord(PURCHASE_ID, TRADE_LOCK_ENDS_AT));

        await schedule();

        expect({ delays: timer().delays, statuses: await statuses() }).toEqual({
            delays: [MINUTE_MS],
            statuses: [TradeRecordStatus.TRADE_LOCKED],
        });
    });

    it("Should leave to a later run a lock that ends after the next one", async () => {
        at(TRADE_LOCK_ENDS_AT - TradeReconciliationStartup.INTERVAL_MS - 1);
        await saved(container, lockedRecord(PURCHASE_ID, TRADE_LOCK_ENDS_AT));

        await schedule();

        expect(timer().delays).toEqual([]);
    });

    it("Should set nothing for a lock without a date or an item no longer locked", async () => {
        at(TRADE_LOCK_ENDS_AT + HOUR_MS);
        await saved(container, lockedRecord(PURCHASE_ID + 1));
        await saved(container, listedRecord());

        await schedule();

        expect(timer().delays).toEqual([]);
    });

    it("Should set one timer for a lock two runs saw", async () => {
        at(TRADE_LOCK_ENDS_AT - MINUTE_MS);
        await saved(container, lockedRecord(PURCHASE_ID, TRADE_LOCK_ENDS_AT));
        await schedule();

        await schedule();

        expect(timer().delays).toEqual([MINUTE_MS]);
    });

    it("Should leave alone an item listed just before its lock ends", async () => {
        at(TRADE_LOCK_ENDS_AT - MINUTE_MS);
        const record = await saved(container, lockedRecord(PURCHASE_ID, TRADE_LOCK_ENDS_AT));
        await schedule();
        await saved(container, listedJustBefore(record));

        await runTimer();

        expect({ statuses: await statuses(), dates: await unlockDates() }).toEqual({
            statuses: [TradeRecordStatus.LISTED],
            dates: [TRADE_LOCK_ENDS_AT - 1],
        });
    });
});
