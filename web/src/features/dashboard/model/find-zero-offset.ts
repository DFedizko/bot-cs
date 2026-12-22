const TOP = 0;
const BOTTOM = 1;

export function findZeroOffset(values: ReadonlyArray<number>): number {
    const highest = Math.max(...values);
    const lowest = Math.min(...values);
    if (highest <= 0 && lowest < 0) return TOP;
    if (lowest >= 0) return BOTTOM;
    return highest / (highest - lowest);
}
