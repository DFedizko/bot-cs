const PERCENT = 100;
const MINUS = "−";
const PLUS = "+";

export function formatDifference(priceCents: number, baseCents: number): string {
    const difference = ((priceCents - baseCents) / baseCents) * PERCENT;
    const size = Math.abs(difference).toFixed(1);
    if (Number(size) === 0) return `${size}%`;
    return `${difference < 0 ? MINUS : PLUS}${size}%`;
}
