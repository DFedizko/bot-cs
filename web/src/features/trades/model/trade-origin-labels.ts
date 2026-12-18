import type { TradeOrigin } from "./trade-origin";

export const TRADE_ORIGIN_LABELS: Readonly<Record<TradeOrigin, string>> = {
    bot: "Bot",
    manual: "Manual",
    unknown: "Unknown",
};
