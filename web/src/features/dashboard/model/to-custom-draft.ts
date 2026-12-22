import type { CustomPeriodDraft } from "./custom-period-draft";
import type { Period } from "./period";
import { startOfDay } from "./start-of-day";

const TIME_WIDTH = 2;
const PAD = "0";

const timeOf = (instant: Date) =>
    `${String(instant.getHours()).padStart(TIME_WIDTH, PAD)}:${String(instant.getMinutes()).padStart(TIME_WIDTH, PAD)}`;

export const toCustomDraft = ({ from, to }: Period): CustomPeriodDraft => ({
    fromDay: startOfDay(from),
    fromTime: timeOf(from),
    toDay: startOfDay(to),
    toTime: timeOf(to),
});
