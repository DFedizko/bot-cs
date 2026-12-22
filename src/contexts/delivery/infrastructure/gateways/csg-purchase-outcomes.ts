import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";

const ERROR: TradeStatus = -1;
const COMPLETED: TradeStatus = 6;
const DECLINED: TradeStatus = 7;
const CANCELED: TradeStatus = 8;
const TIMED_OUT: TradeStatus = 9;
const DISPUTED: TradeStatus = 11;
const COMPLETED_BUT_REVERSIBLE: TradeStatus = 13;
const TRADE_REVERSED: TradeStatus = 14;
const TIMED_OUT_BUT_REVERSIBLE: TradeStatus = 15;

export const CSG_PURCHASE_OUTCOMES: ReadonlyMap<TradeStatus, PurchaseOutcome> = new Map([
    [COMPLETED, PurchaseOutcome.COMPLETED],
    [COMPLETED_BUT_REVERSIBLE, PurchaseOutcome.COMPLETED],
    [ERROR, PurchaseOutcome.CANCELLED],
    [DECLINED, PurchaseOutcome.CANCELLED],
    [CANCELED, PurchaseOutcome.CANCELLED],
    [TIMED_OUT, PurchaseOutcome.CANCELLED],
    [TRADE_REVERSED, PurchaseOutcome.CANCELLED],
    [TIMED_OUT_BUT_REVERSIBLE, PurchaseOutcome.CANCELLED],
]);

export const CSG_UNTRACKED_STATUSES: readonly TradeStatus[] = [...CSG_PURCHASE_OUTCOMES.keys(), DISPUTED];
