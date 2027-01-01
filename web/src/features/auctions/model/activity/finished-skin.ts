import type { ItemDetails } from "./item-details";
import type { StepName } from "./skin-step";

export type FinishedSkin = {
    itemId: string;
    itemName: string | null;
    details: ItemDetails | null;
    result: StepName;
    priceCents: number | null;
    profitCents: number | null;
    endedAt: number;
};
