import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { ON_BID_PLACED } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { BidPlacedEvent } from "@/contexts/trading/bidding/application/place-bid/bid-placed.event";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";

const DEPOSIT_ID = 900000005;
const ACCOUNT_ID = 9000002;
const BID_VALUE = 1236;

let container: Container;

describe("OnBidPlacedAnnounceAttempt", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should announce the bid the account placed on the deposit", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();
        const bid = new BidPlacedEvent({
            auctionId: DEPOSIT_ID,
            accountId: ACCOUNT_ID,
            bidValue: BID_VALUE,
            bidderId: ACCOUNT_ID,
        });

        await container.get(ON_BID_PLACED).on(bid);

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: PurchaseAttemptedEvent.EVENT_NAME,
                payload: {
                    accountId: ACCOUNT_ID,
                    depositId: DEPOSIT_ID,
                    kind: PurchaseAttemptKind.BID,
                    valueCents: BID_VALUE,
                },
            }),
        ]);
    });
});
