import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_GATEWAY,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { CsgTradeHistoryHttpFakeAdapter } from "../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import { caseTransaction, caseWithdrawal } from "../../external/http/csgoempire/__mocks__/case-purchase.mock";
import { mp7Withdrawal } from "../../external/http/csgoempire/__mocks__/trades.mock";
import { purchaseReporting } from "../../external/http/csgoempire/__mocks__/transactions.mock";

const LONG_AGO = 0;
const REPORTED_PERCENTAGES = [
    { percent: -3.73, bps: -373 },
    { percent: -6, bps: -600 },
    { percent: 8.42, bps: 842 },
    { percent: 0, bps: 0 },
    { percent: -4.056, bps: -406 },
];
const NOT_REPORTED = [undefined, null];
const NO_FLOAT = [{ wear: null }, {}];

const purchasesReporting = async (percent: number | null | undefined) => {
    const scenario = { transactions: [purchaseReporting(percent)], withdrawals: [mp7Withdrawal()] };
    container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(new CsgTradeHistoryHttpFakeAdapter(scenario));
    return (await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO)).purchases;
};

let container: Container;

describe("TradeHistoryGatewayCsgAdapter purchase details", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(REPORTED_PERCENTAGES)(
        "Should translate $percent percent into $bps basis points",
        async ({ percent, bps }) => {
            const [purchase] = await purchasesReporting(percent);

            expect(purchase.aboveRecommendedBps).toBe(bps);
        },
    );

    it.each(NOT_REPORTED)("Should leave the percentage unknown when CSGOEmpire reports %p", async (percent) => {
        const [purchase] = await purchasesReporting(percent);

        expect(purchase.aboveRecommendedBps).toBeNull();
    });

    it.each(NO_FLOAT)("Should read a case, sent with the float %j, as an item without a float", async (float) => {
        const scenario = { transactions: [caseTransaction()], withdrawals: [caseWithdrawal(float)] };
        container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(new CsgTradeHistoryHttpFakeAdapter(scenario));

        const { purchases } = await container.get(TRADE_HISTORY_GATEWAY).readSince(LONG_AGO);

        expect(purchases[0].wearFloat).toBeNull();
    });
});
