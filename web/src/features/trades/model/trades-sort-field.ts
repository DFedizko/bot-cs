export type TradesSortField = "boughtAt" | "soldAt" | "aboveReference" | "return" | "dailyReturn";

export const TRADES_SORT_FIELDS: ReadonlyArray<TradesSortField> = [
    "boughtAt",
    "soldAt",
    "aboveReference",
    "return",
    "dailyReturn",
];
