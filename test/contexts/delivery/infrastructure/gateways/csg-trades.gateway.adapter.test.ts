import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CSG_DELIVERY_HTTP, CSG_TRADES } from "@/contexts/delivery/external/di/delivery.identifiers";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { TradeNotFoundError } from "@/contexts/delivery/infrastructure/gateways/errors/trade-not-found.error";
import { TRADE_ID, TRADE_OFFER_ID } from "../../domain/__builders__/delivery.builder";

const UNKNOWN_TRADE_ID = 1;

let container: Container;

describe("CsgTradesGatewayAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should read the trade status", async () => {
        const status = await container.get(CSG_TRADES).getTradeStatus(TRADE_ID);

        expect(status).toEqual({ tradeId: TRADE_ID, tradeOfferId: TRADE_OFFER_ID, status: "Sent" });
    });

    it("Should mark the trade as received", async () => {
        const gateway = container.get(CSG_TRADES);

        await gateway.markAsReceived(TRADE_OFFER_ID);

        expect((await gateway.getTradeStatus(TRADE_ID)).status).toBe("Completed");
    });

    it("Should dispute the trade", async () => {
        const disputeSpy = jest.spyOn(container.get(CSG_DELIVERY_HTTP), "disputeTrade");

        await container.get(CSG_TRADES).dispute(TRADE_OFFER_ID);

        expect(disputeSpy).toHaveBeenCalledWith({ tradeoffer_id: TRADE_OFFER_ID });
    });

    it("Should find no outcome while the purchase is open", async () => {
        expect(await container.get(CSG_TRADES).findOutcome(TRADE_ID)).toBeUndefined();
    });

    it("Should find the outcome of an ended purchase", async () => {
        const gateway = container.get(CSG_TRADES);
        await gateway.markAsReceived(TRADE_OFFER_ID);

        expect(await gateway.findOutcome(TRADE_ID)).toBe(PurchaseOutcome.COMPLETED);
    });

    it("Should find no outcome for an unknown trade", async () => {
        expect(await container.get(CSG_TRADES).findOutcome(UNKNOWN_TRADE_ID)).toBeUndefined();
    });

    it("Should fail to read the status of an unknown trade", async () => {
        const status = container.get(CSG_TRADES).getTradeStatus(UNKNOWN_TRADE_ID);

        await expect(status).rejects.toThrow(TradeNotFoundError);
    });
});
