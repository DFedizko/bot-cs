import type { Container } from "inversify";
import { alertsOf } from "@/__builders__/alerts.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";
import {
    CSG_TRADE_HISTORY_HTTP,
    LATE_CREDITS_WATCHER,
    TRADE_RECORD_EVENTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    ACCOUNT_ID,
    CREDITED_AT,
    CREDITED_CENTS,
    DEPOSIT_ID,
    fact,
    MARKET_HASH_NAME,
    REVERSAL_WINDOW_ENDS_AT,
    SOLD_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import {
    listedRecord,
    reversibleRecord,
    soldRecord,
} from "../../domain/trade-record/__builders__/trade-record.builder";
import { CsgTradeHistoryHttpFakeAdapter } from "../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import { saved } from "../__builders__/saved-trade-record.builder";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const MARGIN_MS = 6 * HOUR_MS;
const LONGEST_WINDOW_MS = 8 * DAY_MS;
const LATE_AT = REVERSAL_WINDOW_ENDS_AT + MARGIN_MS;
const LATE_WITHOUT_END_AT = SOLD_AT + LONGEST_WINDOW_MS + MARGIN_MS;
const OTHER_ACCOUNT_ID = 1;

const checkAt = (now: number, accountId = ACCOUNT_ID, historyRead = true) => {
    jest.spyOn(container.get(CLOCK), "now").mockReturnValue(now);
    return container.get(LATE_CREDITS_WATCHER).check(accountId, historyRead);
};
const alerts = () => alertsOf(container, TRADE_RECORD_ALERT);

let container: Container;

describe("LateCreditsWatcher", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should alert a credit still missing hours after its window ended", async () => {
        const record = await saved(container, reversibleRecord());

        await checkAt(LATE_AT);

        expect(alerts()).toEqual([
            {
                level: "error",
                event: TRADE_RECORD_LOG_EVENTS.CREDIT_LATE,
                fields: {
                    accountId: ACCOUNT_ID,
                    tradeRecordId: record.getId().getValue(),
                    depositId: DEPOSIT_ID,
                    marketHashName: MARKET_HASH_NAME,
                    soldAt: new Date(SOLD_AT).toISOString(),
                    reversalWindowEndsAt: new Date(REVERSAL_WINDOW_ENDS_AT).toISOString(),
                    lateByMs: MARGIN_MS,
                    historyRead: true,
                    alert: TRADE_RECORD_ALERT,
                },
            },
        ]);
    });

    it("Should say when the history could not be read, as the credit may already be there", async () => {
        await saved(container, reversibleRecord());

        await checkAt(LATE_AT, ACCOUNT_ID, false);

        expect(alerts()[0]?.fields.historyRead).toBe(false);
    });

    it("Should stay quiet before the margin ends", async () => {
        await saved(container, reversibleRecord());

        await checkAt(LATE_AT - 1);

        expect(alerts()).toEqual([]);
    });

    it("Should alert, with no end, when the window's end is unknown and the longest one passed", async () => {
        await saved(container, reversibleRecord(null));

        await checkAt(LATE_WITHOUT_END_AT);

        expect(alerts()[0]?.fields).toMatchObject({ reversalWindowEndsAt: null, lateByMs: MARGIN_MS });
    });

    it("Should alert a sale whose window the bot never saw start", async () => {
        await saved(container, soldRecord());

        await checkAt(LATE_WITHOUT_END_AT);

        expect(alerts()).toHaveLength(1);
    });

    it("Should not alert an item that was not sold", async () => {
        await saved(container, listedRecord());

        await checkAt(LATE_WITHOUT_END_AT);

        expect(alerts()).toEqual([]);
    });

    it("Should not alert a credit that arrived", async () => {
        const record = reversibleRecord();
        record.credit(fact("credited", CREDITED_AT), CREDITED_CENTS);
        await saved(container, record);

        await checkAt(LATE_AT);

        expect(alerts()).toEqual([]);
    });

    it("Should not alert the sale of another account", async () => {
        await saved(container, reversibleRecord());

        await checkAt(LATE_AT, OTHER_ACCOUNT_ID);

        expect(alerts()).toEqual([]);
    });

    it("Should not repeat the alert within a day", async () => {
        await saved(container, reversibleRecord());
        await checkAt(LATE_AT);

        await checkAt(LATE_AT + DAY_MS - 1);

        expect(alerts()).toHaveLength(1);
    });

    it("Should alert again a day later while the credit is still missing", async () => {
        await saved(container, reversibleRecord());
        await checkAt(LATE_AT);

        await checkAt(LATE_AT + DAY_MS);

        expect(alerts().map(({ fields }) => fields.lateByMs)).toEqual([MARGIN_MS, MARGIN_MS + DAY_MS]);
    });

    it("Should only observe: no record changes and no call to CSGOEmpire", async () => {
        const history = new CsgTradeHistoryHttpFakeAdapter();
        container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(history);
        await saved(container, reversibleRecord());
        const before = await container.get(TRADE_RECORD_EVENTS_DAO).readAll();

        await checkAt(LATE_AT);

        const after = await container.get(TRADE_RECORD_EVENTS_DAO).readAll();
        expect({ after, calls: history.calls }).toEqual({ after: before, calls: [] });
    });
});
