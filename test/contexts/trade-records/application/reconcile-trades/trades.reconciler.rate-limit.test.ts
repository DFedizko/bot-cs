import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_HISTORY_PACE_TIMER,
    TRADE_RECORD_SYNC_CURSORS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { projectionOf } from "../__builders__/saved-trade-record.builder";
import {
    auctionWin,
    WON_ABOVE_RECOMMENDED_BPS,
    WON_AT,
    WON_DEPOSIT_ID,
    wonWithdrawal,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import { ACCOUNT_ID, creditTransaction } from "../../external/http/csgoempire/__mocks__/transactions.mock";
import type { CsgTradeHistoryScenario } from "../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import { withHistory } from "./__builders__/reconciled-records.builder";

const DAY_MS = 86_400_000;
const BLOCK_MS = 60_000;
const NOW = WON_AT + DAY_MS;
const CURSOR = WON_AT;
const LATER_ROWS = 20;
const FIRST_PAGE_ONLY = 1;
const BOTH_PAGES = 2;
const MORE_THAN_A_BLOCK = 100;
const PAGES_OF_MANY = 5;
const LOOKUPS_UNTIL_LIMIT = 5;
const PAGES = ["transactions:1", "transactions:2"];
const PAGES_AND_LOOKUP: string[] = [...PAGES, `withdrawal:${WON_DEPOSIT_ID}`];

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const cursor = async () => (await container.get(TRADE_RECORD_SYNC_CURSORS_DAO).find(ACCOUNT_ID))?.lastSyncedAt;
const at = (now: number) => jest.spyOn(container.get(CLOCK), "now").mockReturnValue(now);
const limitedAfter = (callsBeforeLimit: number) => {
    const later = Array.from({ length: LATER_ROWS }, (_, index) =>
        creditTransaction({ at: WON_AT + index + 1, stillBlocked: true }),
    );
    return withHistory(container, {
        transactions: [auctionWin(), ...later],
        withdrawals: [wonWithdrawal()],
        callsBeforeLimit,
        rateLimitedCalls: 1,
    });
};

const manyWins = (): CsgTradeHistoryScenario => ({
    transactions: Array.from({ length: MORE_THAN_A_BLOCK }, (_, index) => {
        const win = auctionWin();
        const metadata = { ...win.data.metadata, deposit_id: WON_DEPOSIT_ID + index };
        return { ...win, data: { ...win.data, id: win.data.id + index, metadata } };
    }),
    callsBeforeLimit: PAGES_OF_MANY + LOOKUPS_UNTIL_LIMIT - 1,
    rateLimitedCalls: 1,
});
const passTimeWhilePacing = () => {
    let now = NOW;
    const timer = container.get(TRADE_HISTORY_PACE_TIMER);
    jest.spyOn(container.get(CLOCK), "now").mockImplementation(() => now);
    jest.spyOn(timer, "defer").mockImplementation((task, delayMs) => {
        now += delayMs;
        queueMicrotask(task);
    });
};
const lookupsOf = (calls: string[]) => calls.filter((call) => call.startsWith("withdrawal:")).length;
const settle = () => new Promise((resolve) => setImmediate(resolve));

let container: Container;

describe("TradesReconciler under CSGOEmpire's rate limit", () => {
    beforeEach(async () => {
        container = testContainer();
        at(NOW);
        await container
            .get(TRADE_RECORD_SYNC_CURSORS_DAO)
            .save({ accountId: ACCOUNT_ID, lastSyncedAt: CURSOR, readAt: CURSOR });
    });

    it.each([
        { during: "a page", callsBeforeLimit: FIRST_PAGE_ONLY, calls: PAGES },
        { during: "a purchase lookup", callsBeforeLimit: BOTH_PAGES, calls: PAGES_AND_LOOKUP },
    ])("Should stop at a 429 on $during, asking nothing more", async ({ callsBeforeLimit, calls }) => {
        const history = limitedAfter(callsBeforeLimit);

        await expect(reconcile()).rejects.toBeInstanceOf(HttpError);

        expect({ calls: history.calls, cursor: await cursor() }).toEqual({ calls, cursor: CURSOR });
    });

    it("Should drop the lookups left when it stops, even once the block is over", async () => {
        const history = withHistory(container, manyWins());
        passTimeWhilePacing();

        await reconcile().catch(() => undefined);
        await settle();

        expect(lookupsOf(history.calls)).toBe(LOOKUPS_UNTIL_LIMIT);
    });

    it("Should send nothing while CSGOEmpire still blocks the account", async () => {
        const history = limitedAfter(FIRST_PAGE_ONLY);
        await reconcile().catch(() => undefined);
        at(NOW + BLOCK_MS - 1);

        await expect(reconcile()).rejects.toBeInstanceOf(HttpError);

        expect(history.calls).toEqual(PAGES);
    });

    it.each([FIRST_PAGE_ONLY, BOTH_PAGES])(
        "Should record on the next run what a run stopped after %i calls left unread",
        async (callsBeforeLimit) => {
            limitedAfter(callsBeforeLimit);
            await reconcile().catch(() => undefined);
            at(NOW + BLOCK_MS);

            await reconcile();

            const [row] = await projectionOf(container);
            expect(row.purchaseAboveRecommendedBps).toBe(WON_ABOVE_RECOMMENDED_BPS);
        },
    );
});
