import type { ValueTone } from "@/shared/model/tone/value-tone";

export type TonedValue<TValue> = { value: TValue; tone: ValueTone | null };

export type TonedText = { text: string; tone: ValueTone | null };
