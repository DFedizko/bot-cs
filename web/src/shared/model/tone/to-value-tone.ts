import type { ValueTone } from "./value-tone";

export function toValueTone(value: number | null): ValueTone | null {
    if (value === null || value === 0) return null;
    return value > 0 ? "positive" : "negative";
}
