import type { ValueTone } from "@/shared/model/tone/value-tone";
import type { FigurePart } from "./figure-part";

export type SummaryCard = {
    label: string;
    text: string;
    parts: ReadonlyArray<FigurePart>;
    coin: boolean;
    tone: ValueTone | null;
    note: string | null;
};
