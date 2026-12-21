import { formatSignedPercent } from "@/shared/model/percent/format-signed-percent";

const PPM_PER_PERCENT = 10_000;
const PER_MONTH = " a month";

export const formatMonthlyGrowth = (monthlyGrowthPpm: number) =>
    `${formatSignedPercent(monthlyGrowthPpm / PPM_PER_PERCENT)}${PER_MONTH}`;
