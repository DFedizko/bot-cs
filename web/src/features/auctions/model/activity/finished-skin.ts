import type { StepName } from "./skin-step";

export type FinishedSkin = {
    itemId: string;
    itemName: string | null;
    imageUrl: string | null;
    result: StepName;
    priceCents: number | null;
    profitCents: number | null;
    endedAt: number;
};
