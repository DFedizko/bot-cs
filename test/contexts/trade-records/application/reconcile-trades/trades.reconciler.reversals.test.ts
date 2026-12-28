import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import {
    auctionWin,
    declinedAfterWinning,
    REVERSED_AT,
    reversedPurchase,
    WON_PURCHASE_ID,
    wonWithdrawal,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import { ACCOUNT_ID } from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { withHistory, wonByBot } from "./__builders__/reconciled-records.builder";

const DAY_MS = 86_400_000;
const ONE_REVERSAL = 1;
const OTHER_INVOICE_ID = 900000030;
const OTHER_DEPOSIT_ID = 900000008;
const otherCancelledPurchase = () =>
    declinedAfterWinning().map((payment) => {
        const metadata = { ...payment.data.metadata, deposit_id: OTHER_DEPOSIT_ID };
        return { ...payment, data: { ...payment.data, id: OTHER_INVOICE_ID, metadata } };
    });

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const recordedEvents = () => container.get(TRADE_RECORD_EVENTS_DAO).readAll();
const recordThenReverse = async () => {
    withHistory(container, { transactions: reversedPurchase(), withdrawals: [wonWithdrawal()] });
    await saved(container, wonByBot());
    await reconcile();
};

let container: Container;

describe("TradesReconciler reversed purchases", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(REVERSED_AT + DAY_MS);
    });

    it("Should end a recorded trade whose purchase was reversed, when it was refunded", async () => {
        await recordThenReverse();

        const [row] = await projectionOf(container);
        const last = (await recordedEvents()).at(-1);
        expect({ status: row.status, factKey: last?.factKey, occurredAt: last?.occurredAt }).toEqual({
            status: TradeRecordStatus.REVERSED,
            factKey: `purchase:${WON_PURCHASE_ID}:reversed`,
            occurredAt: REVERSED_AT,
        });
    });

    it("Should record the reversal once, failing nothing", async () => {
        await recordThenReverse();
        const recorded = await recordedEvents();

        await reconcile();

        const failed = await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved();
        expect({ events: await recordedEvents(), failed }).toEqual({ events: recorded, failed: [] });
    });

    it("Should count the reversed purchases it read, but not the cancelled ones", async () => {
        const transactions = [...reversedPurchase(), ...otherCancelledPurchase()];
        withHistory(container, { transactions, withdrawals: [wonWithdrawal()] });

        await reconcile();

        const [run] = logged(container).entriesOf(TRADE_RECORD_LOG_EVENTS.RECONCILED);
        expect(run?.fields.reversalsRead).toBe(ONE_REVERSAL);
    });

    it("Should keep the trade when the same item has a purchase that stands", async () => {
        const transactions = [...reversedPurchase(), auctionWin()];
        withHistory(container, { transactions, withdrawals: [wonWithdrawal()] });

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row.status).toBe(TradeRecordStatus.TRADE_LOCKED);
    });
});
