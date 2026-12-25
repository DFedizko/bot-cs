import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { EndPurchaseCommand } from "@/contexts/delivery/application/end-purchase/end-purchase.command";
import { END_PURCHASE_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";

const PURCHASE = {
    accountId: 1,
    purchaseId: 31000512,
    depositId: 371000764,
    marketHashName: "AWP | Asiimov (Field-Tested)",
    valueCents: 499,
    recommendedCents: 540,
    wearFloat: 0.2,
    outcome: PurchaseOutcome.CANCELLED,
    boughtAt: 1_797_700_000_000,
    endedAt: 1_797_703_600_000,
};
const CSG_STATUS = "Timed Out";

const endPurchase = () => container.get(END_PURCHASE_HANDLER).handle(new EndPurchaseCommand(PURCHASE, CSG_STATUS));

let container: Container;

describe("EndPurchaseCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell the other contexts how the purchase ended", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await endPurchase();

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({ name: PurchaseEndedEvent.EVENT_NAME, payload: PURCHASE }),
        ]);
    });

    it("Should log the outcome next to the status csgoempire reported", async () => {
        await endPurchase();

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.PURCHASE_ENDED)).toEqual([
            {
                level: "info",
                event: DELIVERY_LOG_EVENTS.PURCHASE_ENDED,
                fields: {
                    tradeId: PURCHASE.purchaseId,
                    accountId: PURCHASE.accountId,
                    depositId: PURCHASE.depositId,
                    valueCents: PURCHASE.valueCents,
                    outcome: PurchaseOutcome.CANCELLED,
                    status: CSG_STATUS,
                },
            },
        ]);
    });
});
