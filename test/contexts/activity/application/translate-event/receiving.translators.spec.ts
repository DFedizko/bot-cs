import {
    translateAttempt,
    translateConfirmed,
    translateDelivery,
    translatePurchaseEnded,
    translateReceived,
} from "@/contexts/activity/application/translate-event/receiving.translators";
import { DeliveryProgressedEvent } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { ACCOUNT_ID, ITEM_NAME, LATER, OPENING_PRICE } from "../__builders__/entries.builder";

const LOT_ID = 9001;
const PURCHASE_ID = 7001;
const PURCHASE_ITEM = `purchase-${PURCHASE_ID}`;
const RECEIVED_KEY = `purchase:${PURCHASE_ID}:received`;
const PURCHASE = { accountId: ACCOUNT_ID, purchaseId: PURCHASE_ID };
const BOUGHT = { ...PURCHASE, depositId: LOT_ID, marketHashName: ITEM_NAME, wearFloat: null };

const attempted = (kind: PurchaseAttemptKind): PurchaseAttemptedEvent =>
    new PurchaseAttemptedEvent({ accountId: ACCOUNT_ID, depositId: LOT_ID, kind, valueCents: OPENING_PRICE });
const confirmed = (reportedAt: number | null): PurchaseConfirmedEvent =>
    new PurchaseConfirmedEvent({ ...BOUGHT, priceCents: OPENING_PRICE, recommendedPriceCents: null, reportedAt });
const purchaseEnded = (outcome: PurchaseOutcome): PurchaseEndedEvent =>
    new PurchaseEndedEvent({
        ...BOUGHT,
        valueCents: OPENING_PRICE,
        recommendedCents: null,
        outcome,
        boughtAt: START_OF_TEST_MS,
        endedAt: LATER,
    });

describe("Receiving translators", () => {
    it("Should tell a direct purchase", () => {
        const fact = translateAttempt(attempted(PurchaseAttemptKind.WITHDRAWAL));

        expect(fact?.entry).toMatchObject({ kind: "bought", itemId: String(LOT_ID), priceCents: OPENING_PRICE });
    });

    it("Should leave a bid to the auction's own events", () => {
        const fact = translateAttempt(attempted(PurchaseAttemptKind.BID));

        expect(fact).toBeNull();
    });

    it("Should tie a purchase to the item it was bought as", () => {
        const fact = translateConfirmed(confirmed(LATER));

        expect(fact).toMatchObject({
            alsoKnownAs: PURCHASE_ITEM,
            entry: { kind: "awaiting_offer", itemId: String(LOT_ID), at: LATER },
        });
    });

    it("Should date a purchase by its event when the marketplace gives no date", () => {
        const event = confirmed(null);

        const { entry } = translateConfirmed(event);

        expect(entry.at).toBe(event.ocurredAt.getTime());
    });

    it.each([
        ["offer_accepted", "offer_accepted"],
        ["disputed", "purchase_disputed"],
        ["failed", "delivery_failed"],
    ] as const)("Should tell the delivery step %s as %s", (step, kind) => {
        const { entry } = translateDelivery(new DeliveryProgressedEvent({ ...PURCHASE, step, at: LATER }));

        expect(entry).toMatchObject({ kind, itemId: PURCHASE_ITEM, at: LATER });
    });

    it("Should tell a received item once, whoever reports it", () => {
        const received = translateReceived(new ItemReceivedEvent({ ...PURCHASE, tradeLockEndsAt: LATER }));
        const completed = translatePurchaseEnded(purchaseEnded(PurchaseOutcome.COMPLETED));

        expect([received.key, completed.key]).toEqual([RECEIVED_KEY, RECEIVED_KEY]);
    });

    it("Should tell a cancelled purchase", () => {
        const { entry } = translatePurchaseEnded(purchaseEnded(PurchaseOutcome.CANCELLED));

        expect(entry).toMatchObject({ kind: "purchase_cancelled", at: LATER });
    });
});
