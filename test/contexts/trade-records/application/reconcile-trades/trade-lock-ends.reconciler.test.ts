import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    ACTIVE_TRADES_RECONCILER,
    TRADE_HISTORY_PACE_TIMER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import type { TimerFakeAdapter } from "@/packages/external/scheduling/timer.fake-adapter";
import { ACCOUNT_ID } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { lockedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { wonWithdrawal } from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import { withHistory } from "./__builders__/reconciled-records.builder";

const FIRST = 501;
const SECOND = 502;
const OTHER_ACCOUNT = ACCOUNT_ID + 1;
const FIRST_ENDS_AT = Date.parse("2026-12-08T13:10:00Z");
const SECOND_ENDS_AT = Date.parse("2026-12-08T14:10:00Z");
const SECONDS = 1000;
const ONE_REQUEST = ["active_trades"];
const HISTORY_READ = true;
const TRADE_PACE_MS = 1_000;

const locked = (id: number, endsAt: number | null): Trade => {
    const metadata = endsAt === null ? {} : { trade_protection_end_at: endsAt / SECONDS };
    return wonWithdrawal({ id, item_id: id, metadata });
};
const reconcile = () => container.get(ACTIVE_TRADES_RECONCILER).reconcile(ACCOUNT_ID, HISTORY_READ);
const lockEnds = async () =>
    Object.fromEntries((await projectionOf(container)).map((row) => [row.purchaseId, row.tradeLockEndsAt]));

let container: Container;

describe("TradeLockEndsReconciler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should keep the date a record already has", async () => {
        withHistory(container, { withdrawals: [locked(FIRST, SECOND_ENDS_AT)] });
        await saved(container, lockedRecord(FIRST, FIRST_ENDS_AT));

        await reconcile();

        expect(await lockEnds()).toEqual({ [FIRST]: FIRST_ENDS_AT });
    });

    it("Should leave another account's record without a date", async () => {
        withHistory(container, { withdrawals: [locked(FIRST, FIRST_ENDS_AT)] });
        await saved(container, lockedRecord(FIRST, null, OTHER_ACCOUNT));

        await reconcile();

        expect(await lockEnds()).toEqual({ [FIRST]: null });
    });

    it("Should date several locks with one paced request", async () => {
        const trades = [locked(FIRST, FIRST_ENDS_AT), locked(SECOND, SECOND_ENDS_AT)];
        const history = withHistory(container, { withdrawals: trades });
        await saved(container, lockedRecord(FIRST));
        await saved(container, lockedRecord(SECOND));

        await reconcile();

        const { delays } = container.get(TRADE_HISTORY_PACE_TIMER) as TimerFakeAdapter;
        expect({ calls: history.calls, delays, ends: await lockEnds() }).toEqual({
            calls: ONE_REQUEST,
            delays: [TRADE_PACE_MS],
            ends: { [FIRST]: FIRST_ENDS_AT, [SECOND]: SECOND_ENDS_AT },
        });
    });

    it("Should ask again on the next run for a date CSGOEmpire doesn't show yet", async () => {
        const history = withHistory(container, { withdrawals: [locked(FIRST, null)] });
        await saved(container, lockedRecord(FIRST));
        await reconcile();
        history.knowWithdrawals(locked(FIRST, FIRST_ENDS_AT));

        await reconcile();

        expect({ calls: history.calls.length, ends: await lockEnds() }).toEqual({
            calls: 2,
            ends: { [FIRST]: FIRST_ENDS_AT },
        });
    });

    it("Should leave a record CSGOEmpire no longer lists without a date", async () => {
        withHistory(container, { withdrawals: [locked(SECOND, SECOND_ENDS_AT)] });
        await saved(container, lockedRecord(FIRST));

        await reconcile();

        expect(await lockEnds()).toEqual({ [FIRST]: null });
    });

    it("Should stop at a 429 and send nothing while the account is blocked", async () => {
        const history = withHistory(container, { rateLimitedCalls: 1 });
        await saved(container, lockedRecord(FIRST));
        await reconcile().catch(() => undefined);

        await expect(reconcile()).rejects.toBeInstanceOf(HttpError);

        expect(history.calls).toEqual(ONE_REQUEST);
    });
});
