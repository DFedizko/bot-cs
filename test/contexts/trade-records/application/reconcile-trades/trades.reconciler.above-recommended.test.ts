import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";
import {
    CASE_NAME,
    CASE_PURCHASE_CENTS,
    CASE_PURCHASE_ID,
    caseTransaction,
    caseWithdrawal,
} from "../../external/http/csgoempire/__mocks__/case-purchase.mock";
import { mp7Withdrawal } from "../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    MP7_BOUGHT_AT,
    purchaseReporting,
    purchaseTransaction,
} from "../../external/http/csgoempire/__mocks__/transactions.mock";
import { mp7BoughtByBot, mp7Listed, withHistory } from "./__builders__/reconciled-records.builder";

const DAY_MS = 86_400_000;
const MP7_ABOVE_RECOMMENDED_BPS = -373;
const NOT_REPORTED = undefined;

const reconcile = () => container.get(TRADES_RECONCILER).reconcile(ACCOUNT_ID);

let container: Container;

describe("TradesReconciler above recommended at purchase", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(MP7_BOUGHT_AT + DAY_MS);
    });

    it("Should record it for a purchase made by hand", async () => {
        withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            origin: TradeRecordOrigin.MANUAL,
            purchaseAboveRecommendedBps: MP7_ABOVE_RECOMMENDED_BPS,
        });
    });

    it.each([mp7BoughtByBot, mp7Listed])(
        "Should record it for a purchase the bot already recorded, however far the trade went",
        async (recorded) => {
            withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });
            await saved(container, recorded());

            await reconcile();

            const [row] = await projectionOf(container);
            expect(row).toMatchObject({
                origin: TradeRecordOrigin.BOT,
                purchaseAboveRecommendedBps: MP7_ABOVE_RECOMMENDED_BPS,
            });
        },
    );

    it("Should record it only once", async () => {
        withHistory(container, { transactions: [purchaseTransaction()], withdrawals: [mp7Withdrawal()] });
        await reconcile();
        const recorded = await container.get(TRADE_RECORD_EVENTS_DAO).readAll();

        await reconcile();

        expect(await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).toEqual(recorded);
    });

    it("Should leave it unknown when CSGOEmpire reported none, failing nothing", async () => {
        withHistory(container, { transactions: [purchaseReporting(NOT_REPORTED)], withdrawals: [mp7Withdrawal()] });

        await reconcile();

        const [row] = await projectionOf(container);
        const failed = await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved();
        expect({ bps: row.purchaseAboveRecommendedBps, failed }).toEqual({ bps: null, failed: [] });
    });

    it("Should record a case without a float, never a zero", async () => {
        withHistory(container, { transactions: [caseTransaction()], withdrawals: [caseWithdrawal({})] });

        await reconcile();

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            purchaseId: CASE_PURCHASE_ID,
            marketHashName: CASE_NAME,
            purchaseCents: CASE_PURCHASE_CENTS,
            wearFloat: null,
        });
    });
});
