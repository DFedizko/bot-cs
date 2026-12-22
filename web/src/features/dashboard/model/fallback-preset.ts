import type { PeriodPreset } from "./period-preset";

export const FALLBACK_PRESET: Exclude<PeriodPreset, "custom"> = "this-month";
