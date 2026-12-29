import type { ItemDetails } from "../activity/item-details";

export type Pattern = { kind: "fade" | "blue"; label: string; value: string };

const DECIMALS = 1;

const format = (percentage: number) => `${Number(percentage.toFixed(DECIMALS))}%`;

export function toPattern(details: ItemDetails | null): Pattern | null {
    if (!details) return null;
    const { fadePercentage, bluePercentage } = details;
    if (fadePercentage !== null) return { kind: "fade", label: "Fade", value: format(fadePercentage) };
    return bluePercentage === null ? null : { kind: "blue", label: "Blue", value: format(bluePercentage) };
}
