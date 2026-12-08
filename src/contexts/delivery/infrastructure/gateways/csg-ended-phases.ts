import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";

const PENDING: TradeStatus = 0;
const RECEIVED: TradeStatus = 1;
const PROCESSING: TradeStatus = 2;
const SENDING: TradeStatus = 3;
const CONFIRMING: TradeStatus = 4;
const SENT: TradeStatus = 5;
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

export const CSG_LIVE_STATUSES: readonly TradeStatus[] = [PENDING, RECEIVED, PROCESSING, SENDING, CONFIRMING, SENT];
