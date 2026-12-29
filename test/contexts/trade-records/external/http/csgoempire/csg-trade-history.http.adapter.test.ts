import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { CsgTradeHistoryHttpAdapter } from "@/contexts/trade-records/external/http/csgoempire/csg-trade-history.http.adapter";
import { activeTradesFound, MP7_DEPOSIT_ID, mp7Deposit, tradeFound } from "./__mocks__/trades.mock";
import { transactionsPage } from "./__mocks__/transactions.mock";

const PAGE = 3;

let container: Container;

describe("CsgTradeHistoryHttpAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should get a page of the transaction history from the documented path", async () => {
        const client = container.get(CSGOEMPIRE_HTTP_CLIENT);
        const getSpy = jest.spyOn(client, "get").mockResolvedValue(transactionsPage([], PAGE));

        await new CsgTradeHistoryHttpAdapter(client).getTransactions({ page: PAGE });

        expect(getSpy).toHaveBeenCalledWith(`/user/transactions?page=${PAGE}`);
    });

    it("Should get a trade by id and type from the documented path", async () => {
        const client = container.get(CSGOEMPIRE_HTTP_CLIENT);
        const getSpy = jest.spyOn(client, "get").mockResolvedValue(tradeFound(mp7Deposit()));

        await new CsgTradeHistoryHttpAdapter(client).getTrade({ id: MP7_DEPOSIT_ID, type: "deposit" });

        expect(getSpy).toHaveBeenCalledWith(`/trading/user/trade/${MP7_DEPOSIT_ID}/deposit`);
    });

    it("Should get every active trade in one request from the documented path", async () => {
        const client = container.get(CSGOEMPIRE_HTTP_CLIENT);
        const getSpy = jest.spyOn(client, "get").mockResolvedValue(activeTradesFound([]));

        await new CsgTradeHistoryHttpAdapter(client).getActiveTrades();

        expect(getSpy.mock.calls).toEqual([["/trading/user/trades"]]);
    });
});
