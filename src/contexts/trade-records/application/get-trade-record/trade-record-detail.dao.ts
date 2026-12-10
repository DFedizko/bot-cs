import type { TradeRecordReading } from "../trade-record.dto";
import type { TradeRecordStep } from "./get-trade-record.response";

export type TradeRecordDetail = {
    record: TradeRecordReading;
    timeline: TradeRecordStep[];
};

export interface TradeRecordDetailDao {
    findById(tradeRecordId: string): Promise<TradeRecordDetail | undefined>;
}
