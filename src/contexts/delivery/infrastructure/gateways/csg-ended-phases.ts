import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";

const COMPLETED: TradeStatus = 6;
const CANCELED: TradeStatus = 8;
const TIMED_OUT: TradeStatus = 9;
const CREDITED: TradeStatus = 10;
const COMPLETED_BUT_REVERSIBLE: TradeStatus = 13;
const TIMED_OUT_BUT_REVERSIBLE: TradeStatus = 15;

export const CSG_ENDED_PHASES: ReadonlyMap<TradeStatus, SaleTradePhase> = new Map([
    [COMPLETED, SaleTradePhase.COMPLETED],
    [CREDITED, SaleTradePhase.COMPLETED],
    [COMPLETED_BUT_REVERSIBLE, SaleTradePhase.COMPLETED],
    [CANCELED, SaleTradePhase.CANCELLED],
    [TIMED_OUT, SaleTradePhase.TIMED_OUT],
    [TIMED_OUT_BUT_REVERSIBLE, SaleTradePhase.TIMED_OUT],
]);
