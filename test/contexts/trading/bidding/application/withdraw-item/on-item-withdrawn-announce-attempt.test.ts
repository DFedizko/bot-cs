import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { ON_ITEM_WITHDRAWN } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ItemWithdrawnEvent } from "@/contexts/trading/bidding/application/withdraw-item/item-withdrawn.event";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";

const DEPOSIT_ID = 370950022;
const ACCOUNT_ID = 7170787;
const PURCHASE_ID = 31356600;
const TRADE_OFFER_ID = 298883412;
const VALUE = 4024;

let container: Container;

describe("OnItemWithdrawnAnnounceAttempt", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should announce the withdrawal at its fixed price", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();
        const withdrawal = new ItemWithdrawnEvent({
            itemId: DEPOSIT_ID,
            accountId: ACCOUNT_ID,
            value: VALUE,
            tradeId: PURCHASE_ID,
            tradeOfferId: TRADE_OFFER_ID,
        });

        await container.get(ON_ITEM_WITHDRAWN).on(withdrawal);

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: PurchaseAttemptedEvent.EVENT_NAME,
                payload: {
                    accountId: ACCOUNT_ID,
                    depositId: DEPOSIT_ID,
                    kind: PurchaseAttemptKind.WITHDRAWAL,
                    valueCents: VALUE,
                },
            }),
        ]);
    });
});
