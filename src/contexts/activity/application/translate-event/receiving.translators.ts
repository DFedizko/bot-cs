import type { DeliveryProgressedEvent, DeliveryStep } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import type { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import type { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import type { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import type { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import type { ActivityFact, TradeKind } from "../activity-entry";
import { purchaseItemId, purchaseKey, tradeFact } from "./trade-fact";

const DELIVERY_KINDS: Readonly<Record<DeliveryStep, TradeKind>> = {
    offer_accepted: "offer_accepted",
    disputed: "purchase_disputed",
    failed: "delivery_failed",
};
const RECEIVED = "received";
const RECEIVING = "receiving";
const CANCELLED = "cancelled";

export const translateAttempt = ({ eventId, payload, ocurredAt }: PurchaseAttemptedEvent): ActivityFact | null => {
    const { accountId, depositId, kind, valueCents: priceCents } = payload;
    if (kind !== PurchaseAttemptKind.WITHDRAWAL) return null;
    const itemId = String(depositId);
    return tradeFact({ key: eventId, kind: "bought", accountId, itemId, at: ocurredAt.getTime(), priceCents });
};

export const translateConfirmed = ({ payload, ocurredAt }: PurchaseConfirmedEvent): ActivityFact => {
    const { accountId, purchaseId, depositId, marketHashName: itemName, priceCents, reportedAt } = payload;
    return tradeFact({
        key: purchaseKey(purchaseId, RECEIVING),
        alsoKnownAs: purchaseItemId(purchaseId),
        kind: "awaiting_offer",
        accountId,
        itemId: String(depositId),
        itemName,
        at: reportedAt ?? ocurredAt.getTime(),
        priceCents,
    });
};

export const translateDelivery = ({ payload }: DeliveryProgressedEvent): ActivityFact => {
    const { accountId, purchaseId, step, at } = payload;
    const key = purchaseKey(purchaseId, step);
    return tradeFact({ key, kind: DELIVERY_KINDS[step], accountId, itemId: purchaseItemId(purchaseId), at });
};

export const translateReceived = ({ payload, ocurredAt }: ItemReceivedEvent): ActivityFact => {
    const { accountId, purchaseId, tradeLockEndsAt: until } = payload;
    const itemId = purchaseItemId(purchaseId);
    const key = purchaseKey(purchaseId, RECEIVED);
    return tradeFact({ key, kind: "received", accountId, itemId, at: ocurredAt.getTime(), until });
};

export const translatePurchaseEnded = ({ payload, ocurredAt }: PurchaseEndedEvent): ActivityFact => {
    const { accountId, purchaseId, depositId, outcome, endedAt, valueCents, marketHashName } = payload;
    const isCompleted = outcome === PurchaseOutcome.COMPLETED;
    return tradeFact({
        key: purchaseKey(purchaseId, isCompleted ? RECEIVED : CANCELLED),
        alsoKnownAs: purchaseItemId(purchaseId),
        kind: isCompleted ? "received" : "purchase_cancelled",
        accountId,
        itemId: String(depositId),
        itemName: marketHashName,
        at: endedAt ?? ocurredAt.getTime(),
        priceCents: valueCents,
    });
};
