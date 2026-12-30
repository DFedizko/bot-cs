import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { DeliveryProgressedEvent } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { announce, toldEntries } from "../__builders__/activity.builder";
import { ACCOUNT_ID, ITEM_NAME, LATER, OPENING_PRICE } from "../__builders__/commands.builder";

const LOT_ID = 9001;
const PURCHASE_ID = 7001;
const PURCHASE = { accountId: ACCOUNT_ID, purchaseId: PURCHASE_ID };
const BOUGHT = { ...PURCHASE, depositId: LOT_ID, marketHashName: ITEM_NAME, wearFloat: null };
const RECEIVED = new ItemReceivedEvent({ ...PURCHASE, tradeLockEndsAt: LATER, steamOfferId: null });

const attempted = (kind: PurchaseAttemptKind): PurchaseAttemptedEvent =>
    new PurchaseAttemptedEvent({ accountId: ACCOUNT_ID, depositId: LOT_ID, kind, valueCents: OPENING_PRICE });
const confirmed = (reportedAt: number | null): PurchaseConfirmedEvent =>
    new PurchaseConfirmedEvent({
        ...BOUGHT,
        priceCents: OPENING_PRICE,
        recommendedPriceCents: null,
        itemDetails: itemDetails(),
        reportedAt,
    });
const purchaseEnded = (outcome: PurchaseOutcome): PurchaseEndedEvent =>
    new PurchaseEndedEvent({
        ...BOUGHT,
        valueCents: OPENING_PRICE,
        recommendedCents: null,
        outcome,
        boughtAt: START_OF_TEST_MS,
        endedAt: LATER,
    });

let container: Container;

describe("Purchase listeners", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell a direct purchase", async () => {
        await announce(container, attempted(PurchaseAttemptKind.WITHDRAWAL));

        expect(toldEntries(container)).toMatchObject([
            { kind: "bought", itemId: String(LOT_ID), priceCents: OPENING_PRICE },
        ]);
    });

    it("Should leave a bid to the auction's own events", async () => {
        await announce(container, attempted(PurchaseAttemptKind.BID));

        expect(toldEntries(container)).toEqual([]);
    });

    it("Should tie later steps to the item the purchase was bought as", async () => {
        await announce(container, confirmed(LATER), RECEIVED);

        expect(toldEntries(container)).toMatchObject([
            { kind: "awaiting_offer", itemId: String(LOT_ID), at: LATER },
            { kind: "received", itemId: String(LOT_ID), until: LATER },
        ]);
    });

    it("Should date a purchase by its event when the marketplace gives no date", async () => {
        const event = confirmed(null);

        await announce(container, event);

        expect(toldEntries(container)).toMatchObject([{ at: event.ocurredAt.getTime() }]);
    });

    it.each([
        ["offer_accepted", "offer_accepted"],
        ["disputed", "purchase_disputed"],
        ["failed", "delivery_failed"],
    ] as const)("Should tell the delivery step %s as %s", async (step, kind) => {
        await announce(container, new DeliveryProgressedEvent({ ...PURCHASE, step, at: LATER }));

        expect(toldEntries(container)).toMatchObject([{ kind, itemId: `purchase-${PURCHASE_ID}`, at: LATER }]);
    });

    it("Should tell a received item once, whoever reports it", async () => {
        await announce(container, RECEIVED, purchaseEnded(PurchaseOutcome.COMPLETED));

        expect(toldEntries(container)).toMatchObject([{ kind: "received" }]);
    });

    it("Should tell a cancelled purchase", async () => {
        await announce(container, purchaseEnded(PurchaseOutcome.CANCELLED));

        expect(toldEntries(container)).toMatchObject([{ kind: "purchase_cancelled", at: LATER }]);
    });
});
