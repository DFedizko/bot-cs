import type { PeriodPreset } from "./period-preset";

export const PERIOD_PRESET_LABELS: Readonly<Record<PeriodPreset, string>> = {
    today: "Today",
    "last-24-hours": "Last 24 hours",
    "this-week": "This week",
    "this-month": "This month",
    "this-year": "This year",
    "last-year": "Last year",
    custom: "Custom",
};
