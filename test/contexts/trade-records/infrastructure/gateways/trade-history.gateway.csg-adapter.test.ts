import { alertsOf } from "@/__builders__/alerts.builder";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_GATEWAY,
    TRADE_RECORD_TIMER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { TimerFakeAdapter } from "@/packages/external/scheduling/timer.fake-adapter";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import {
    CsgTradeHistoryHttpFakeAdapter,
    type CsgTradeHistoryScenario,
} from "../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import {
    MP7_DEPOSIT_ID,
    MP7_PURCHASE_ID,
    MP7_RECEIVED_AT,
    MP7_RECOMMENDED_CENTS,
    MP7_REVERSAL_WINDOW_ENDS_AT,
    MP7_REVERSIBLE_AT,
    MP7_SELLER_CLICKED_SEND_AT,
    MP7_WEAR,
    mp7Deposit,
    mp7Withdrawal,
} from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    auctionWin,
    declinedBids,
    reversedPurchase,
    WON_AT,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import {
    creditTransaction,
    MP7_ASSET_ID,
    MP7_BOUGHT_AT,
    MP7_CREDITED_AT,
    MP7_EXPECTED_PRICE,
    MP7_ITEM_ID_WHEN_BOUGHT,
    MP7_NAME,
    MP7_PURCHASE_CENTS,
    MP7_PURCHASE_INVOICE_ID,
    outbidTransaction,
    partialCreditTransaction,
    pendingPurchaseTransaction,
    purchaseTransaction,
    tipTransaction,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";

const LONG_AGO = 0;
const AFTER_THE_WIN = WON_AT + 3_600_000;
const MP7_ABOVE_RECOMMENDED_BPS = -373;
const UNKNOWN_DEPOSIT_ID = 1;
const PAGE_SIZE = 20;
const RATE_LIMITED_TWICE = 2;
const ALWAYS_RATE_LIMITED = 100;
const PENDING_AT = MP7_CREDITED_AT - 1;
const SUGGESTED_IN_CENTS_BY_MISTAKE = 44;
const ANOTHER_ITEM_ID = 302266626;

const withHistory = (scenario: CsgTradeHistoryScenario) => {
    const fake = new CsgTradeHistoryHttpFakeAdapter(scenario);
    container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(fake);
    return fake;
};

let container: Container;

describe("TradeHistoryGatewayCsgAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("readSince", () => {
        it("Should read a completed purchase from its invoice", async () => {
            withHistory({ transactions: [purchaseTransaction()] });

            const { purchases } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            expect(purchases).toEqual([
                {
                    invoiceId: MP7_PURCHASE_INVOICE_ID,
                    depositId: MP7_ITEM_ID_WHEN_BOUGHT,
                    aboveRecommendedBps: MP7_ABOVE_RECOMMENDED_BPS,
                    boughtAt: MP7_BOUGHT_AT,
                },
            ]);
        });

        it("Should ignore outbid bids and tips", async () => {
            withHistory({ transactions: [outbidTransaction(), tipTransaction()] });

            const history = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            expect(history).toMatchObject({ purchases: [], credits: [] });
        });

        it("Should read a credit once, at its last payment, for the expected price", async () => {
            withHistory({ transactions: [partialCreditTransaction(), creditTransaction()] });

            const { credits } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            expect(credits).toEqual([
                {
                    assetId: String(MP7_ASSET_ID),
                    marketHashName: MP7_NAME,
                    creditedCents: MP7_EXPECTED_PRICE,
                    creditedAt: MP7_CREDITED_AT,
                },
            ]);
        });

        it("Should not take a sale still blocked in its reversal window as credited", async () => {
            withHistory({ transactions: [creditTransaction({ stillBlocked: true })] });

            const { credits } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            expect(credits).toEqual([]);
        });

        it("Should stop reading at the first page older than the cursor", async () => {
            const older = Array.from({ length: PAGE_SIZE }, (_, index) => tipTransaction(index));
            const fake = withHistory({ transactions: [creditTransaction(), ...older] });

            await container.get(TRADE_HISTORY_GATEWAY).readSince(MP7_CREDITED_AT);

            expect(fake.calls).toEqual(["transactions:1"]);
        });

        it("Should sync up to the newest transaction it read", async () => {
            withHistory({ transactions: [tipTransaction(), creditTransaction()] });

            const { syncedUntil } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            expect(syncedUntil).toBe(MP7_CREDITED_AT);
        });

        it("Should sync only up to the oldest purchase still in progress", async () => {
            withHistory({ transactions: [pendingPurchaseTransaction(PENDING_AT), creditTransaction()] });

            const { syncedUntil } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            expect(syncedUntil).toBe(PENDING_AT);
        });

        it("Should not sync past a purchase still in its reversal window", async () => {
            withHistory({ transactions: [auctionWin(), tipTransaction(), creditTransaction({ at: AFTER_THE_WIN })] });

            const { syncedUntil } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            expect(syncedUntil).toBe(WON_AT);
        });

        it("Should sync past declined and reversed purchases, which never change again", async () => {
            const settled = [...declinedBids(), ...reversedPurchase()];
            withHistory({ transactions: [...settled, creditTransaction({ at: AFTER_THE_WIN })] });

            const { syncedUntil } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            expect(syncedUntil).toBe(AFTER_THE_WIN);
        });

        it("Should keep the cursor when nothing new happened", async () => {
            withHistory({});

            const { syncedUntil } = await container.get(TRADE_HISTORY_GATEWAY).readSince(MP7_CREDITED_AT);

            expect(syncedUntil).toBe(MP7_CREDITED_AT);
        });

        it("Should back off and try again while CSGOEmpire rate limits the account", async () => {
            withHistory({ transactions: [creditTransaction()], rateLimitedCalls: RATE_LIMITED_TWICE });

            const { credits } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

            const timer = container.get(TRADE_RECORD_TIMER) as TimerFakeAdapter;
            expect({ credits: credits.length, waits: timer.delays }).toEqual({ credits: 1, waits: [1_000, 2_000] });
        });

        it("Should give up when the rate limit never ends", async () => {
            withHistory({ rateLimitedCalls: ALWAYS_RATE_LIMITED });

            await expect(container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO)).rejects.toBeInstanceOf(HttpError);
        });
    });

    describe("findPurchase", () => {
        it("Should read the details of the withdrawal of a purchase", async () => {
            withHistory({ withdrawals: [mp7Withdrawal()] });

            const purchase = await container.get(TRADE_HISTORY_GATEWAY).findPurchase(MP7_ITEM_ID_WHEN_BOUGHT);

            expect(purchase).toEqual({
                purchaseId: MP7_PURCHASE_ID,
                depositId: MP7_ITEM_ID_WHEN_BOUGHT,
                marketHashName: MP7_NAME,
                wearFloat: MP7_WEAR,
                purchaseCents: MP7_PURCHASE_CENTS,
                recommendedCents: MP7_RECOMMENDED_CENTS,
                receivedAt: MP7_RECEIVED_AT,
            });
        });

        it("Should leave unknown a recommended price implausible next to the price paid", async () => {
            const withdrawal = mp7Withdrawal();
            const item = { ...withdrawal.item, suggested_price: SUGGESTED_IN_CENTS_BY_MISTAKE };
            withHistory({ withdrawals: [mp7Withdrawal({ item })] });

            const purchase = await container.get(TRADE_HISTORY_GATEWAY).findPurchase(MP7_ITEM_ID_WHEN_BOUGHT);

            expect(purchase).toEqual(expect.objectContaining({ recommendedCents: null }));
        });

        it("Should alert a withdrawal whose item is not the deposit its invoice names", async () => {
            const withdrawal = mp7Withdrawal({ item_id: ANOTHER_ITEM_ID });
            withHistory({
                withdrawalsUnderDeposit: [[MP7_ITEM_ID_WHEN_BOUGHT, withdrawal]],
            });

            await container.get(TRADE_HISTORY_GATEWAY).findPurchase(MP7_ITEM_ID_WHEN_BOUGHT);

            expect(alertsOf(container, TRADE_RECORD_ALERT)).toEqual([
                expect.objectContaining({
                    event: TRADE_RECORD_LOG_EVENTS.INVOICE_MISMATCH,
                    fields: expect.objectContaining({ itemId: ANOTHER_ITEM_ID, depositId: MP7_ITEM_ID_WHEN_BOUGHT }),
                }),
            ]);
        });

        it("Should keep the deposit its invoice names when the withdrawal names another item", async () => {
            const withdrawal = mp7Withdrawal({ item_id: ANOTHER_ITEM_ID });
            withHistory({
                withdrawalsUnderDeposit: [[MP7_ITEM_ID_WHEN_BOUGHT, withdrawal]],
            });

            const purchase = await container.get(TRADE_HISTORY_GATEWAY).findPurchase(MP7_ITEM_ID_WHEN_BOUGHT);

            expect(purchase).toEqual(expect.objectContaining({ depositId: MP7_ITEM_ID_WHEN_BOUGHT }));
        });

        it("Should not alert a withdrawal whose item is the deposit its invoice names", async () => {
            withHistory({ withdrawals: [mp7Withdrawal()] });

            await container.get(TRADE_HISTORY_GATEWAY).findPurchase(MP7_ITEM_ID_WHEN_BOUGHT);

            expect(alertsOf(container, TRADE_RECORD_ALERT)).toEqual([]);
        });

        it("Should find no purchase for a deposit CSGOEmpire does not know", async () => {
            withHistory({});

            expect(await container.get(TRADE_HISTORY_GATEWAY).findPurchase(UNKNOWN_DEPOSIT_ID)).toBeUndefined();
        });
    });

    describe("findSale", () => {
        it("Should read when the sale was sent, became reversible and when its window ends", async () => {
            withHistory({ deposits: [mp7Deposit()] });

            const sale = await container.get(TRADE_HISTORY_GATEWAY).findSale(MP7_DEPOSIT_ID);

            expect(sale).toEqual({
                depositId: MP7_DEPOSIT_ID,
                saleCents: MP7_EXPECTED_PRICE,
                soldAt: MP7_SELLER_CLICKED_SEND_AT,
                reversibleAt: MP7_REVERSIBLE_AT,
                reversalWindowEndsAt: MP7_REVERSAL_WINDOW_ENDS_AT,
            });
        });

        it("Should find no sale for a deposit CSGOEmpire does not know", async () => {
            withHistory({});

            expect(await container.get(TRADE_HISTORY_GATEWAY).findSale(UNKNOWN_DEPOSIT_ID)).toBeUndefined();
        });
    });
});
