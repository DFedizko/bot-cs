import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    TRADE_RECORD_SYNC_CURSORS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import type { Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import type { Transaction } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import {
    MP7_REVERSAL_WINDOW_ENDS_AT,
    MP7_REVERSIBLE_AT,
    mp7Deposit,
} from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    completeSaleInvoice,
    MP7_CREDITED_AT,
    pendingSaleInvoice,
    tipTransaction,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { mp7Listed, withHistory } from "./__builders__/reconciled-records.builder";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const LONG_AGO = 0;
const SALE_DAY = MP7_REVERSIBLE_AT;
const READ_IN_WINDOW_AT = SALE_DAY + HOUR_MS;
const READ_AFTER_CREDIT_AT = MP7_CREDITED_AT + 5 * MINUTE_MS;
const COMPLETED_AT = Date.parse("2026-10-30T10:44:29Z");
const SALE_DAY_TEXT = new Date(SALE_DAY).toISOString().slice(0, 19).replace("T", " ");
const NO_WINDOW = { metadata: { ...mp7Deposit().metadata, trade_protection_end_at: undefined } };
const NEVER_ACCEPTED = { ...mp7Deposit().metadata, verified_as_accepted_by_automation: false };

const UNPAID = [
    { status: 5, status_message: "Sent" },
    { status: 15, status_message: "Timed Out But Reversible" },
    { status: 99, status_message: "Something New" },
];
const ENDED = [
    { status: 8, status_message: "Canceled", recordStatus: TradeRecordStatus.TRADABLE, metadata: NEVER_ACCEPTED },
    { status: 9, status_message: "Timed Out", recordStatus: TradeRecordStatus.TRADABLE, metadata: NEVER_ACCEPTED },
    { status: 11, status_message: "Disputed", recordStatus: TradeRecordStatus.DISPUTED },
    { status: 14, status_message: "Trade Reversed", recordStatus: TradeRecordStatus.REVERSED },
];
const newerTip = (): Transaction => ({ ...tipTransaction(), timestamp_raw: SALE_DAY + MINUTE_MS });
const stillReversible = () => mp7Deposit({ status: 13, status_message: "Completed But Reversible" });
const reconcileAt = async (now: number, transactions: Transaction[], deposits: Trade[] = [mp7Deposit()]) => {
    jest.spyOn(container.get(CLOCK), "now").mockReturnValue(now);
    history.replaceWith(...transactions);
    history.knowDeposits(...deposits);
    await container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
};
const syncedUntil = async () => (await container.get(TRADE_RECORD_SYNC_CURSORS_DAO).find(ACCOUNT_ID))?.lastSyncedAt;
const recorded = async () => (await projectionOf(container))[0];

let container: Container;
let history: ReturnType<typeof withHistory>;

describe("TradesReconciler credit dating", () => {
    beforeEach(async () => {
        container = testContainer();
        history = withHistory(container, {});
        const longAgo = { accountId: ACCOUNT_ID, lastSyncedAt: LONG_AGO, readAt: LONG_AGO };
        await container.get(TRADE_RECORD_SYNC_CURSORS_DAO).save(longAgo);
        await saved(container, mp7Listed());
    });

    describe("When the invoice is complete while the sale can still be reversed", () => {
        it("Should record the sale and its window, but no credit", async () => {
            await reconcileAt(READ_IN_WINDOW_AT, [completeSaleInvoice(SALE_DAY)], [stillReversible()]);

            expect(await recorded()).toMatchObject({ status: TradeRecordStatus.REVERSIBLE, creditedAt: null });
        });

        it("Should credit it once the window ended, though newer transactions came after it", async () => {
            const transactions = [completeSaleInvoice(SALE_DAY), newerTip()];
            await reconcileAt(READ_IN_WINDOW_AT, transactions, [stillReversible()]);

            await reconcileAt(READ_AFTER_CREDIT_AT, transactions);

            expect(await recorded()).toMatchObject({
                status: TradeRecordStatus.CREDITED,
                creditedAt: COMPLETED_AT,
            });
        });

        it("Should keep the cursor at the invoice until it is credited", async () => {
            await reconcileAt(READ_IN_WINDOW_AT, [completeSaleInvoice(SALE_DAY), newerTip()], [stillReversible()]);

            expect(await syncedUntil()).toBe(SALE_DAY);
        });
    });

    describe("When the invoice is complete but the deposit is not paid", () => {
        it.each(UNPAID)("Should wait for the credit while the deposit is $status_message", async (state) => {
            await reconcileAt(READ_IN_WINDOW_AT, [completeSaleInvoice(SALE_DAY), newerTip()], [mp7Deposit(state)]);

            expect([(await recorded()).creditedAt, await syncedUntil()]).toEqual([null, SALE_DAY]);
        });

        it.each(ENDED)("Should record how it ended, and move on, when it was $status_message", async (ended) => {
            const { recordStatus, ...state } = ended;
            const transactions = [completeSaleInvoice(SALE_DAY), newerTip()];

            await reconcileAt(READ_IN_WINDOW_AT, transactions, [mp7Deposit(state)]);

            expect([(await recorded()).status, await syncedUntil()]).toEqual([recordStatus, SALE_DAY + MINUTE_MS]);
        });

        it("Should show no sale while the buyer never accepted it, and keep waiting", async () => {
            const unaccepted = mp7Deposit({ status: 13, metadata: NEVER_ACCEPTED });
            await reconcileAt(READ_IN_WINDOW_AT, [completeSaleInvoice(SALE_DAY), newerTip()], [unaccepted]);

            expect(await recorded()).toMatchObject({ status: TradeRecordStatus.LISTED, soldAt: null });
            expect(await syncedUntil()).toBe(SALE_DAY);
        });

        it("Should wait for the end of a known window when the deposit cannot be found", async () => {
            await reconcileAt(READ_IN_WINDOW_AT, [completeSaleInvoice(SALE_DAY)], [stillReversible()]);

            await reconcileAt(READ_IN_WINDOW_AT + HOUR_MS, [completeSaleInvoice(SALE_DAY)], []);

            expect((await recorded()).status).toBe(TradeRecordStatus.REVERSIBLE);
        });
    });

    describe("When CSGOEmpire dates the invoice at the credit", () => {
        it("Should date the credit with the invoice", async () => {
            await reconcileAt(READ_IN_WINDOW_AT, []);

            await reconcileAt(READ_AFTER_CREDIT_AT, [completeSaleInvoice(MP7_CREDITED_AT)]);

            expect(await recorded()).toMatchObject({
                status: TradeRecordStatus.CREDITED,
                creditedAt: MP7_CREDITED_AT,
            });
        });

        it("Should date it with the invoice when the bot first reads it days later", async () => {
            await reconcileAt(MP7_CREDITED_AT + 48 * HOUR_MS, [completeSaleInvoice(MP7_CREDITED_AT)]);

            expect((await recorded()).creditedAt).toBe(MP7_CREDITED_AT);
        });
    });

    describe("When CSGOEmpire dates the invoice at the sale and only changes its status", () => {
        it("Should still find the credit after newer transactions, dated when the deposit completed", async () => {
            await reconcileAt(READ_IN_WINDOW_AT, [pendingSaleInvoice(SALE_DAY), newerTip()]);

            await reconcileAt(READ_AFTER_CREDIT_AT, [completeSaleInvoice(SALE_DAY), newerTip()]);

            expect(await recorded()).toMatchObject({
                status: TradeRecordStatus.CREDITED,
                creditedAt: COMPLETED_AT,
            });
        });

        it("Should date it when the bot read it if CSGOEmpire gives no completion time", async () => {
            await reconcileAt(READ_IN_WINDOW_AT, [pendingSaleInvoice(SALE_DAY)], []);

            await reconcileAt(READ_AFTER_CREDIT_AT, [completeSaleInvoice(SALE_DAY)], []);

            expect((await recorded()).creditedAt).toBe(READ_AFTER_CREDIT_AT);
        });

        it("Should never take the sale day for a pending invoice, even without a known window", async () => {
            const deposit = mp7Deposit(NO_WINDOW);
            await reconcileAt(READ_IN_WINDOW_AT, [pendingSaleInvoice(SALE_DAY)], [deposit]);

            await reconcileAt(READ_AFTER_CREDIT_AT, [completeSaleInvoice(SALE_DAY)], [deposit]);

            expect((await recorded()).creditedAt).toBe(COMPLETED_AT);
        });

        it("Should not take the sale day when the bot was off during the whole window", async () => {
            await reconcileAt(READ_AFTER_CREDIT_AT, [completeSaleInvoice(SALE_DAY)]);

            expect(await recorded()).toMatchObject({
                reversalWindowEndsAt: MP7_REVERSAL_WINDOW_ENDS_AT,
                creditedAt: COMPLETED_AT,
            });
        });

        it("Should not take the sale day when the window's end is unknown and the bot never saw it pending", async () => {
            await reconcileAt(READ_AFTER_CREDIT_AT, [completeSaleInvoice(SALE_DAY)], [mp7Deposit(NO_WINDOW)]);

            expect((await recorded()).creditedAt).toBe(COMPLETED_AT);
        });

        it("Should date it when the bot read it if the deposit's own time is still the sale day", async () => {
            const deposit = mp7Deposit({ updated_at: SALE_DAY_TEXT });

            await reconcileAt(READ_AFTER_CREDIT_AT, [completeSaleInvoice(SALE_DAY)], [deposit]);

            expect((await recorded()).creditedAt).toBe(READ_AFTER_CREDIT_AT);
        });

        it("Should date it when the bot read it if nothing tells when the item was sold", async () => {
            await reconcileAt(READ_AFTER_CREDIT_AT, [completeSaleInvoice(SALE_DAY)], []);

            expect((await recorded()).creditedAt).toBe(READ_AFTER_CREDIT_AT);
        });
    });
});
