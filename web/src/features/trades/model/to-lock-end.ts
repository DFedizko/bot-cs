import type { TradeRecord } from "./trade-record";

export const toLockEnd = ({ status, tradeLockEndsAt }: TradeRecord): number | null =>
    status === "trade_locked" && tradeLockEndsAt !== null ? Date.parse(tradeLockEndsAt) : null;
