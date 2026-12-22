import type { ValueTone } from "@/shared/model/tone/value-tone";

export type ForecastBar = {
    month: string;
    tick: string;
    title: string;
    value: number;
    text: string;
    profitText: string;
    coin: boolean;
    tone: ValueTone | null;
};
