import type { ActivityFact, TradeEntry } from "../activity-entry";

type TradeFactProps = Pick<TradeEntry, "accountId" | "at" | "itemId" | "kind"> &
    Partial<TradeEntry> & { key: string; alsoKnownAs?: string };

export const purchaseItemId = (purchaseId: number): string => `purchase-${purchaseId}`;
export const purchaseKey = (purchaseId: number, step: string): string => `purchase:${purchaseId}:${step}`;
export const depositKey = (depositId: number, step: string): string => `deposit:${depositId}:${step}`;

export const tradeFact = ({ key, alsoKnownAs, ...entry }: TradeFactProps): ActivityFact => ({
    key,
    alsoKnownAs,
    entry: { itemName: null, priceCents: null, profitCents: null, until: null, ...entry },
});
