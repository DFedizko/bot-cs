import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { alertsOf } from "@/__builders__/alerts.builder";
import { logged } from "@/__builders__/logged.builder";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";
import { BotAttemptKind } from "@/contexts/trade-records/domain/trade-record/bot-attempt";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADE_RECORD_SYNC_CURSORS_DAO,
    TRADES_RECONCILER,
    PURCHASE_ATTEMPTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordPurchaseCommand } from "@/contexts/trade-records/application/record-purchase/record-purchase.command";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import { mp7BoughtByBot, mp7Listed, withHistory } from "./__builders__/reconciled-records.builder";
import {
    MP7_PURCHASE_ID,
    MP7_RECEIVED_AT,
    MP7_REVERSAL_WINDOW_ENDS_AT,
    MP7_REVERSIBLE_AT,
    mp7Deposit,
    mp7Withdrawal,
} from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    creditTransaction,
    pendingPurchaseTransaction,
    MP7_BOUGHT_AT,
    MP7_CREDITED_AT,
    MP7_EXPECTED_PRICE,
    MP7_ITEM_ID_WHEN_BOUGHT,
    MP7_NAME,
    MP7_PURCHASE_CENTS,
    purchaseTransaction,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const LONG_AGO = 0;
const NONE = 0;
const ONE_CREDIT = 1;
const PURCHASE_CONFIRMED = "purchase_confirmed";
const FAILED_ATTEMPTS = 6;
const DAY_MS = 86_400_000;
const FIRST_LOOKBACK_DAYS = 30;
const NOW = MP7_CREDITED_AT + DAY_MS;
const OUTBID_GAP_CENTS = 50;
const botBid = (bidCents: number) =>
    container.get(PURCHASE_ATTEMPTS_DAO).remember({
        accountId: ACCOUNT_ID,
        depositId: MP7_ITEM_ID_WHEN_BOUGHT,
        kind: BotAttemptKind.BID,
        valueCents: bidCents,
        attemptedAt: LONG_AGO,
    });
const stoppedAt = (at: number) =>
    container.get(TRADE_RECORD_SYNC_CURSORS_DAO).save({ accountId: ACCOUNT_ID, lastSyncedAt: at, readAt: at });

const failedBotPurchase = () => ({
    eventName: PURCHASE_CONFIRMED,
    payload: JSON.stringify(
        new RecordPurchaseCommand({
            accountId: ACCOUNT_ID,
            purchaseId: MP7_PURCHASE_ID,
            depositId: MP7_ITEM_ID_WHEN_BOUGHT,
            marketHashName: MP7_NAME,
            purchaseCents: MP7_PURCHASE_CENTS,
            purchaseReferenceCents: null,
            wearFloat: null,
            itemDetails: itemDetails(),
            at: MP7_BOUGHT_AT,
        }),
    ),
    error: "database is locked",
    attempts: FAILED_ATTEMPTS,
    firstFailedAt: MP7_BOUGHT_AT,
    lastFailedAt: MP7_BOUGHT_AT,
});

let container: Container;

describe("TradesReconciler", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(NOW);
    });

    describe("Purchases", () => {
        it("Should record a trade the user bought by hand, received", async () => {
            withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });
            await stoppedAt(LONG_AGO);

            await reconcile();

            const [row] = await projectionOf(container);
            expect(row).toMatchObject({
                origin: TradeRecordOrigin.MANUAL,
                status: TradeRecordStatus.TRADE_LOCKED,
                purchaseId: MP7_PURCHASE_ID,
                purchaseCents: MP7_PURCHASE_CENTS,
                boughtAt: MP7_BOUGHT_AT,
                receivedAt: MP7_RECEIVED_AT,
            });
        });

        it("Should record a purchase won at the bot's bid as the bot's, even when it missed its event", async () => {
            withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });
            await stoppedAt(LONG_AGO);
            await botBid(MP7_PURCHASE_CENTS);

            await reconcile();

            const [row] = await projectionOf(container);
            expect(row).toMatchObject({ origin: TradeRecordOrigin.BOT, purchaseId: MP7_PURCHASE_ID });
        });

        it("Should record a purchase the person won over the bot's bid as manual", async () => {
            withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });
            await stoppedAt(LONG_AGO);
            await botBid(MP7_PURCHASE_CENTS - OUTBID_GAP_CENTS);

            await reconcile();

            const [row] = await projectionOf(container);
            expect(row).toMatchObject({ origin: TradeRecordOrigin.MANUAL, purchaseId: MP7_PURCHASE_ID });
        });

        it("Should leave a purchase whose bot fact failed to that fact, never calling it manual", async () => {
            withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });
            await stoppedAt(LONG_AGO);
            await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).record(failedBotPurchase());

            await reconcile();

            expect(await projectionOf(container)).toEqual([]);
        });

        it("Should fill the receipt the bot missed for its own purchase", async () => {
            withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });
            await stoppedAt(LONG_AGO);
            await saved(container, mp7BoughtByBot());

            await reconcile();

            const [row] = await projectionOf(container);
            expect(row).toMatchObject({ origin: TradeRecordOrigin.BOT, status: TradeRecordStatus.TRADE_LOCKED });
        });

        it("Should record nothing for a purchase it already recorded in full", async () => {
            withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });
            await stoppedAt(LONG_AGO);
            await reconcile();
            const recorded = await container.get(TRADE_RECORD_EVENTS_DAO).readAll();

            await reconcile();

            expect(await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).toEqual(recorded);
        });

        it("Should look back a month the first time it runs for an account", async () => {
            const tooOld = NOW - (FIRST_LOOKBACK_DAYS + 1) * DAY_MS;
            withHistory(container, {
                transactions: [purchaseTransaction({ at: tooOld })],
                withdrawals: [mp7Withdrawal()],
            });

            await reconcile();

            expect(await projectionOf(container)).toEqual([]);
        });
    });

    describe("Credits", () => {
        it("Should fill every sale step up to the credit of a listed trade", async () => {
            withHistory(container, { transactions: [creditTransaction()], deposits: [mp7Deposit()] });
            await stoppedAt(LONG_AGO);
            await saved(container, mp7Listed());

            await reconcile();

            const [row] = await projectionOf(container);
            expect(row).toMatchObject({
                status: TradeRecordStatus.CREDITED,
                saleCents: MP7_EXPECTED_PRICE,
                saleReferenceCents: null,
                deliveredAt: MP7_REVERSIBLE_AT,
                reversalWindowEndsAt: MP7_REVERSAL_WINDOW_ENDS_AT,
                creditedCents: MP7_EXPECTED_PRICE,
                creditedAt: MP7_CREDITED_AT,
            });
        });

        it("Should alert about a credit of an item no trade record holds", async () => {
            withHistory(container, { transactions: [creditTransaction()], deposits: [mp7Deposit()] });
            await stoppedAt(LONG_AGO);

            await reconcile();

            expect(alertsOf(container, TRADE_RECORD_ALERT)).toEqual([
                expect.objectContaining({ level: "error", event: TRADE_RECORD_LOG_EVENTS.UNKNOWN_CREDIT }),
            ]);
        });

        it("Should alert about the same unknown credit only once", async () => {
            withHistory(container, {
                transactions: [creditTransaction(), pendingPurchaseTransaction(LONG_AGO + 1)],
                deposits: [mp7Deposit()],
            });
            await stoppedAt(LONG_AGO);
            await reconcile();

            await reconcile();

            expect(alertsOf(container, TRADE_RECORD_ALERT)).toHaveLength(1);
        });
    });

    describe("Cursor", () => {
        it("Should remember where it stopped for the account", async () => {
            withHistory(container, { transactions: [creditTransaction()] });
            await stoppedAt(LONG_AGO);

            await reconcile();

            expect((await container.get(TRADE_RECORD_SYNC_CURSORS_DAO).find(ACCOUNT_ID))?.lastSyncedAt).toBe(
                MP7_CREDITED_AT,
            );
        });
    });

    describe("Run", () => {
        it("Should log each run with what it read and how many facts it found missing", async () => {
            withHistory(container, { transactions: [creditTransaction()] });
            await stoppedAt(LONG_AGO);

            await reconcile();

            expect(logged(container).entriesOf(TRADE_RECORD_LOG_EVENTS.RECONCILED)).toEqual([
                {
                    level: "info",
                    event: TRADE_RECORD_LOG_EVENTS.RECONCILED,
                    fields: {
                        accountId: ACCOUNT_ID,
                        since: LONG_AGO,
                        syncedUntil: MP7_CREDITED_AT,
                        purchasesRead: NONE,
                        reversalsRead: NONE,
                        creditsRead: ONE_CREDIT,
                        missingFacts: NONE,
                    },
                },
            ]);
        });
    });
});
