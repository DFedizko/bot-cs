import type { TradeStatus } from "./trade-status";

export const TRADE_STATUS_LABELS: Readonly<Record<TradeStatus, string>> = {
    bought: "Bought",
    receiving: "Receiving",
    trade_locked: "Trade locked",
    tradable: "Tradable",
    listed: "Listed",
    sold: "Sold",
    reversible: "Reversible",
    credited: "Credited",
    cancelled: "Cancelled",
    disputed: "Disputed",
    reversed: "Reversed",
};
