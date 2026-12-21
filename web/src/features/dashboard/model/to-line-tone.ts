import type { ValueTone } from "@/shared/model/tone/value-tone";

const ZERO = 0;

export function toLineTone(values: ReadonlyArray<number>): ValueTone | null {
    if (values.every((value) => value >= ZERO)) return "positive";
    return values.every((value) => value <= ZERO) ? "negative" : null;
}
