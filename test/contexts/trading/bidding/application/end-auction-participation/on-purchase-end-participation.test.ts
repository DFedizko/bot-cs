import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import type { Event } from "@/packages/building-blocks/event";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { OnPurchaseEndParticipation } from "@/contexts/trading/bidding/application/end-auction-participation/on-purchase-end-participation";
import { AUCTION_PARTICIPATION_REPO } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";

const AUCTION_ID = 900000007;
const ITEM = {
    accountId: 1,
    purchaseId: 90000005,
    depositId: AUCTION_ID,
    marketHashName: "AWP | Asiimov (Field-Tested)",
    wearFloat: null,
};
const PRICE_CENTS = 499;
const PURCHASES: Event<unknown>[] = [
    new PurchaseConfirmedEvent({
        ...ITEM,
        priceCents: PRICE_CENTS,
        recommendedPriceCents: null,
        itemDetails: itemDetails(),
        reportedAt: null,
    }),
    new PurchaseEndedEvent({
        ...ITEM,
        valueCents: PRICE_CENTS,
        recommendedCents: null,
        outcome: PurchaseOutcome.CANCELLED,
        boughtAt: null,
        endedAt: null,
    }),
];

const announce = async (event: Event<unknown>): Promise<void> => {
    const listeners = await container.getAllAsync(ASYNC_EVENT_LISTENER);
    const interested = listeners
        .filter((listener) => listener instanceof OnPurchaseEndParticipation)
        .filter((listener) => listener.subscribedTo() === event.name);
    await Promise.all(interested.map((listener) => listener.on(event as never)));
};

let container: Container;

describe("OnPurchaseEndParticipation", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(PURCHASES)("Should end the participation of an auction the bot won, on $name", async (event) => {
        await container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation({ auctionId: AUCTION_ID }));

        await announce(event);

        expect(await container.get(AUCTION_PARTICIPATION_REPO).findAll()).toEqual([]);
    });
});
