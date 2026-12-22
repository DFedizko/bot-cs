import type { ValueTone } from "@/shared/model/tone/value-tone";

export const TONE_CLASSES: Readonly<Record<ValueTone, string>> = {
    positive: "text-positive",
    negative: "text-danger",
};
