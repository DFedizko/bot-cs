import { ActiveTradesGatewayCsgAdapter } from "@/contexts/trading/bidding/infrastructure/gateways/active-trades.gateway.csg-adapter";
import type { TradeStatus } from "@/contexts/trading/shared/infrastructure/csgoempire/types/trade-status";
import { activeTrades } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { CsgoempireTradeHttpFakeAdapter } from "../../external/http/csgoempire/csgoempire-trade.http.fake-adapter";

const [WITHDRAWAL] = activeTrades.data.withdrawals;
const HOLDING_COINS: TradeStatus[] = [0, 1, 2, 3, 4, 5, 10, 11];
const SETTLED: TradeStatus[] = [-1, 6, 7, 8, 9, 13, 14, 15];

const tradesIn = async (status: TradeStatus) => {
    const http = new CsgoempireTradeHttpFakeAdapter();
    const data = { deposits: [], withdrawals: [{ ...WITHDRAWAL!, status }] };
    jest.spyOn(http, "getActiveTrades").mockResolvedValue({ success: true, data });
    return new ActiveTradesGatewayCsgAdapter(http).getActiveTrades();
};

describe("ActiveTradesGatewayCsgAdapter", () => {
    it.each(HOLDING_COINS)("Should list a purchase whose coins are still held, in status %d", async (status) => {
        const trades = await tradesIn(status);

        expect(trades).toEqual([{ itemId: WITHDRAWAL!.item_id, value: WITHDRAWAL!.total_value }]);
    });

    it.each(SETTLED)("Should leave out a purchase already paid or refunded, in status %d", async (status) => {
        expect(await tradesIn(status)).toEqual([]);
    });
});
