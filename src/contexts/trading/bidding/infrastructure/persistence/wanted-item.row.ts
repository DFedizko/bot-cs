import type { MaxForType } from "../../domain/wanted-item/max-for/max-for";

export type WantedItemRow = {
    accountId: number;
    marketHashName: string;
    maxForType: MaxForType;
    maxForPercentage: string | null;
    maxForValueCents: number | null;
    enabled: boolean;
    addedAt: number;
    updatedAt: number;
};
