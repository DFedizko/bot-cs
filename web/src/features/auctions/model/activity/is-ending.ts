import type { StepName } from "./skin-step";

const ENDINGS: ReadonlyArray<StepName> = [
    "lost",
    "left",
    "not_joined",
    "received",
    "delivery_failed",
    "purchase_disputed",
    "purchase_cancelled",
    "listing_cancelled",
    "sale_disputed",
    "sale_reversed",
    "credited",
];

export const isEnding = (step: StepName): boolean => ENDINGS.includes(step);
