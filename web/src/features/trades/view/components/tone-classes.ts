import type { ValueTone } from "../../model/value-tone";

export const TONE_CLASSES: Readonly<Record<ValueTone, string>> = {
    positive: "text-positive",
    negative: "text-danger",
};
