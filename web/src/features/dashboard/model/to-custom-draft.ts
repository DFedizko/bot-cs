import type { CustomPeriodDraft } from "./custom-period-draft";
import type { Period } from "./period";

const TIME_WIDTH = 2;
const PAD = "0";

const startOfDay = (instant: Date) => new Date(instant.getFullYear(), instant.getMonth(), instant.getDate());

const timeOf = (instant: Date) =>
    `${String(instant.getHours()).padStart(TIME_WIDTH, PAD)}:${String(instant.getMinutes()).padStart(TIME_WIDTH, PAD)}`;

export const toCustomDraft = ({ from, to }: Period): CustomPeriodDraft => ({
    fromDay: startOfDay(from),
    fromTime: timeOf(from),
    toDay: startOfDay(to),
    toTime: timeOf(to),
});
