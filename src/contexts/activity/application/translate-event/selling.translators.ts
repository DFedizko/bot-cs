import type { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import type { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import type { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import type { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import type { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import type { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import type { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import type { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import type { ActivityFact, TradeKind } from "../activity-entry";
import { depositKey, tradeFact } from "./trade-fact";

type DepositEvent = {
    payload: { accountId: number; depositId: number; reportedAt?: number | null };
    ocurredAt: Date;
};

const LISTED = "listed";
const SOLD = "sold";
const ACCEPTED = "accepted";
const REVERSIBLE = "reversible";
const CREDITED = "credited";
const ENDING_KINDS: Readonly<Record<DepositEnding, TradeKind>> = {
    [DepositEnding.CANCELLED]: "listing_cancelled",
    [DepositEnding.TIMED_OUT]: "listing_cancelled",
    [DepositEnding.DISPUTED]: "sale_disputed",
    [DepositEnding.REVERSED]: "sale_reversed",
};

const saleOf = ({ payload, ocurredAt }: DepositEvent) => ({
    accountId: payload.accountId,
    itemId: String(payload.depositId),
    at: payload.reportedAt ?? ocurredAt.getTime(),
});

export const translateDeposited = (event: ItemDepositedEvent): ActivityFact => {
    const { depositId, marketHashName: itemName, priceCents } = event.payload;
    const sale = saleOf(event);
    return tradeFact({
        key: depositKey(depositId, `${LISTED}:${sale.at}`),
        kind: "listed",
        ...sale,
        itemName,
        priceCents,
    });
};

export const translateSold = (event: ItemSoldEvent): ActivityFact => {
    const { depositId, marketHashName: itemName, coinValue } = event.payload;
    const sale = saleOf(event);
    const key = depositKey(depositId, `${SOLD}:${sale.at}`);
    return tradeFact({ key, kind: "buyer_found", ...sale, itemName, priceCents: coinValue ?? null });
};

export const translateOfferSent = (event: SaleOfferSentEvent): ActivityFact =>
    tradeFact({ key: event.eventId, kind: "sale_offer_sent", ...saleOf(event) });

export const translateOfferAccepted = (event: SaleOfferAcceptedEvent): ActivityFact =>
    tradeFact({ key: depositKey(event.payload.depositId, ACCEPTED), kind: "sale_accepted", ...saleOf(event) });

export const translateOfferCancelled = (event: SaleOfferCancelledEvent): ActivityFact =>
    tradeFact({ key: event.eventId, kind: "sale_offer_cancelled", ...saleOf(event) });

export const translateReversible = (event: DepositReversibleEvent): ActivityFact => {
    const { depositId, reversalWindowEndsAt: until } = event.payload;
    return tradeFact({ key: depositKey(depositId, REVERSIBLE), kind: "held", ...saleOf(event), until });
};

export const translateCredited = (event: DepositCreditedEvent): ActivityFact => {
    const { depositId, coinValue: priceCents } = event.payload;
    return tradeFact({ key: depositKey(depositId, CREDITED), kind: "credited", ...saleOf(event), priceCents });
};

export const translateDepositEnded = (event: DepositEndedEvent): ActivityFact => {
    const { depositId, ending } = event.payload;
    return tradeFact({ key: depositKey(depositId, ending), kind: ENDING_KINDS[ending], ...saleOf(event) });
};
