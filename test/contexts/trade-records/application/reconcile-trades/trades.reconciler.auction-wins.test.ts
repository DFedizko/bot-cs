import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_SYNC_CURSORS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import {
    auctionWin,
    declinedBids,
    fixedPricePurchase,
    HANDED_OVER_AT,
    reversedPurchase,
    sentWithdrawal,
    settledWithdrawal,
    WON_ABOVE_RECOMMENDED_BPS,
    WON_AT,
    WON_CENTS,
    WON_PURCHASE_ID,
    wonWithdrawal,
    wonWithoutHandover,
} from "../../external/http/csgoempire/__mocks__/auction-purchases.mock";
import { ACCOUNT_ID } from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { withHistory, wonByBot } from "./__builders__/reconciled-records.builder";

const DAY_MS = 86_400_000;
const ABOVE_RECOMMENDED_REPORTED = "trade_record.above_recommended_reported";

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);
const eventNames = async () => (await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).map((event) => event.eventType);

let container: Container;

describe("TradesReconciler auction wins", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(WON_AT + DAY_MS);
    });

    it("Should record the percentage of an auction win still in its reversal window", async () => {
        withHistory(container, { transactions: [auctionWin()], withdrawals: [wonWithdrawal()] });

        await reconcile();

        expect(await projectionOf(container)).toEqual([
            expect.objectContaining({
                purchaseId: WON_PURCHASE_ID,
                purchaseCents: WON_CENTS,
                purchaseAboveRecommendedBps: WON_ABOVE_RECOMMENDED_BPS,
            }),
        ]);
    });

    it("Should use the winning bid only, never the declined ones of the same item", async () => {
        const transactions = [...declinedBids(), auctionWin()];
        withHistory(container, { transactions, withdrawals: [wonWithdrawal()] });

        await reconcile();

        const reported = (await eventNames()).filter((name) => name === ABOVE_RECOMMENDED_REPORTED);
        const [row] = await projectionOf(container);
        expect({ reported, bps: row.purchaseAboveRecommendedBps }).toEqual({
            reported: [ABOVE_RECOMMENDED_REPORTED],
            bps: WON_ABOVE_RECOMMENDED_BPS,
        });
    });

    it.each([
        { invoices: "declined", transactions: declinedBids() },
        { invoices: "reversed", transactions: reversedPurchase() },
    ])("Should never record $invoices invoices as a purchase", async ({ transactions }) => {
        withHistory(container, { transactions, withdrawals: [wonWithdrawal()] });

        await reconcile();

        expect(await projectionOf(container)).toEqual([]);
    });

    it("Should fill the percentage of a recorded trade the cursor still waits on, once", async () => {
        withHistory(container, { transactions: [auctionWin()], withdrawals: [wonWithdrawal()] });
        const cursor = { accountId: ACCOUNT_ID, lastSyncedAt: WON_AT, updatedAt: WON_AT };
        await container.get(TRADE_RECORD_SYNC_CURSORS_DAO).save(cursor);
        await saved(container, wonByBot());
        const before = await eventNames();
        await reconcile();

        await reconcile();

        expect(await eventNames()).toEqual([...before, ABOVE_RECOMMENDED_REPORTED]);
    });

    it("Should leave the percentage of a fixed-price purchase unknown", async () => {
        withHistory(container, { transactions: [fixedPricePurchase()], withdrawals: [wonWithdrawal()] });

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ purchaseId: WON_PURCHASE_ID, purchaseAboveRecommendedBps: null });
    });

    it.each([
        { trade: "in its reversal window", withdrawal: wonWithdrawal() },
        { trade: "settled after it", withdrawal: settledWithdrawal() },
    ])("Should date the receipt of a trade $trade when the item was handed over", async ({ withdrawal }) => {
        withHistory(container, { transactions: [auctionWin()], withdrawals: [withdrawal] });

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ status: TradeRecordStatus.TRADE_LOCKED, receivedAt: HANDED_OVER_AT });
    });

    it.each([{}, { completed_but_reversible_at: null }])(
        "Should leave the receipt unknown while CSGOEmpire reports the handover as %j",
        async (handedOver) => {
            withHistory(container, {
                transactions: [auctionWin()],
                withdrawals: [wonWithoutHandover(handedOver)],
            });

            await reconcile();

            const [row] = await projectionOf(container);
            expect(row).toMatchObject({ status: TradeRecordStatus.RECEIVING, receivedAt: null });
        },
    );

    it("Should not take an item the seller only sent as received", async () => {
        withHistory(container, { transactions: [auctionWin()], withdrawals: [sentWithdrawal()] });

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ status: TradeRecordStatus.RECEIVING, receivedAt: null });
    });
});
