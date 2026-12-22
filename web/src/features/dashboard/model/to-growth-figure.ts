import { toValueTone } from "@/shared/model/tone/to-value-tone";
import { formatMonthlyGrowth } from "./format-monthly-growth";
import type { GrowthFigure } from "./growth-figure";

export const toGrowthFigure = (monthlyGrowthPpm: number | null): GrowthFigure | null =>
    monthlyGrowthPpm === null
        ? null
        : { text: formatMonthlyGrowth(monthlyGrowthPpm), tone: toValueTone(monthlyGrowthPpm) };
