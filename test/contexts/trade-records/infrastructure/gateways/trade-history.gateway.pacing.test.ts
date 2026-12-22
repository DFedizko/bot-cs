import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_GATEWAY,
    TRADE_HISTORY_PACE_TIMER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { TimerFakeAdapter } from "@/packages/external/scheduling/timer.fake-adapter";
import { CsgTradeHistoryHttpPaced } from "@/contexts/trade-records/infrastructure/http/csgoempire/csg-trade-history.http.paced";
import { CsgTradeHistoryHttpFakeAdapter } from "../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import { mp7Withdrawal } from "../../external/http/csgoempire/__mocks__/trades.mock";
import { MP7_BOUGHT_AT, purchaseTransaction } from "../../external/http/csgoempire/__mocks__/transactions.mock";

const LONG_AGO = 0;
const MINUTE_MS = 60_000;
const PURCHASES = [
    { itemId: 501, purchaseId: 601 },
    { itemId: 502, purchaseId: 602 },
    { itemId: 503, purchaseId: 603 },
];
const ONE_PAGE_AND_THREE_TRADES = 4;

const withThreePurchases = () => {
    const fake = new CsgTradeHistoryHttpFakeAdapter({
        transactions: PURCHASES.map(({ itemId }, index) =>
            purchaseTransaction({ itemId, at: MP7_BOUGHT_AT + index * MINUTE_MS }),
        ),
        withdrawals: PURCHASES.map(({ itemId, purchaseId }) => mp7Withdrawal({ id: purchaseId, item_id: itemId })),
    });
    container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(fake);
    return fake;
};

const trackLookupsInFlight = (fake: CsgTradeHistoryHttpFakeAdapter): number[] => {
    const inFlight: number[] = [];
    const lookUp = fake.getTrade.bind(fake);
    let running = 0;
    jest.spyOn(fake, "getTrade").mockImplementation(async (request) => {
        running += 1;
        inFlight.push(running);
        const trade = await lookUp(request);
        running -= 1;
        return trade;
    });
    return inFlight;
};

const lookUpAll = async () => {
    const history = container.get(TRADE_HISTORY_GATEWAY);
    const { purchases } = await history.readSince(LONG_AGO);
    await Promise.all(purchases.map(({ depositId }) => history.findPurchase(depositId)));
};

let container: Container;

describe("TradeHistoryGatewayCsgAdapter pacing", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should look the purchases up one at a time", async () => {
        const inFlight = trackLookupsInFlight(withThreePurchases());

        await lookUpAll();

        expect(inFlight).toEqual([1, 1, 1]);
    });

    it("Should wait the pace before each request to CSGOEmpire", async () => {
        withThreePurchases();

        await lookUpAll();

        const timer = container.get(TRADE_HISTORY_PACE_TIMER) as TimerFakeAdapter;
        expect(timer.delays).toEqual(Array(ONE_PAGE_AND_THREE_TRADES).fill(CsgTradeHistoryHttpPaced.PACE_MS));
    });
});
