import type { ValueTone } from "@/shared/model/tone/value-tone";

export type ProfitPoint = {
    bucket: string;
    tick: string;
    title: string;
    value: number;
    text: string;
    coin: boolean;
    tone: ValueTone | null;
};
