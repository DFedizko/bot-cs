import type { Container } from "inversify";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { CSG_DELIVERY_HTTP } from "@/contexts/delivery/external/di/delivery.identifiers";
import { TRADE_ID, TRADE_OFFER_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { deliveryContainer } from "../../di/__builders__/delivery-container.builder";
import { disputeTradeSuccess, markAsReceivedSuccess, sentWithdrawal } from "./__mocks__/trade.mock";
import { activeTrades } from "./__mocks__/trade-withdrawal.mock";

let container: Container;

describe("CsgDeliveryHttpAdapter", () => {
    beforeEach(() => {
        container = deliveryContainer("production");
    });

    it("Should post mark as received to the documented path", async () => {
        const postSpy = jest
            .spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "post")
            .mockResolvedValue(markAsReceivedSuccess);

        await container.get(CSG_DELIVERY_HTTP).markAsReceived({ tradeoffer_id: TRADE_OFFER_ID });

        expect(postSpy).toHaveBeenCalledWith(`/trading/deposit/${TRADE_OFFER_ID}/received`);
    });

    it("Should post the dispute to the documented path, giving up before the next check", async () => {
        const postSpy = jest
            .spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "post")
            .mockResolvedValue(disputeTradeSuccess);

        await container.get(CSG_DELIVERY_HTTP).disputeTrade({ tradeoffer_id: TRADE_OFFER_ID });

        expect(postSpy).toHaveBeenCalledWith(`/trading/deposit/${TRADE_OFFER_ID}/dispute`, { timeoutMs: 20_000 });
    });

    it("Should get the active trades from the documented path", async () => {
        const getSpy = jest.spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "get").mockResolvedValue(activeTrades());

        await container.get(CSG_DELIVERY_HTTP).getActiveTrades();

        expect(getSpy).toHaveBeenCalledWith("/trading/user/trades");
    });

    it("Should get the withdrawal from the documented path", async () => {
        const getSpy = jest
            .spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "get")
            .mockResolvedValue({ success: true, data: sentWithdrawal() });

        await container.get(CSG_DELIVERY_HTTP).getTrade({ depositId: TRADE_ID, type: "withdrawal" });

        expect(getSpy).toHaveBeenCalledWith(`/trading/user/trade/${TRADE_ID}/withdrawal`);
    });
});
