import { TRADE_ORIGIN_LABELS } from "./trade-origin-labels";
import type { TradeOrigin } from "./trade-origin";

export const TRADE_ORIGINS = Object.keys(TRADE_ORIGIN_LABELS) as ReadonlyArray<TradeOrigin>;
