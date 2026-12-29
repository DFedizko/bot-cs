import type { TradesSortField } from "./trades-sort-field";

export const TRADES_SORT_LABELS: Readonly<Record<TradesSortField, string>> = {
    boughtAt: "Bought",
    soldAt: "Sold",
    aboveRecommended: "% off",
    return: "Return",
    dailyReturn: "Daily return",
};
