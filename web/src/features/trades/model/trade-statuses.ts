import { TRADE_STATUS_LABELS } from "./trade-status-labels";
import type { TradeStatus } from "./trade-status";

export const TRADE_STATUSES = Object.keys(TRADE_STATUS_LABELS) as ReadonlyArray<TradeStatus>;
