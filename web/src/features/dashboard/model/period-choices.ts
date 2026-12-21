import type { PeriodChoice } from "./period-choice";
import { PERIOD_PRESET_LABELS } from "./period-preset-labels";
import { PERIOD_PRESETS } from "./period-presets";

export const PERIOD_CHOICES: ReadonlyArray<PeriodChoice> = PERIOD_PRESETS.map((value) => ({
    value,
    label: PERIOD_PRESET_LABELS[value],
}));
