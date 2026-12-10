import type { TradeRecordDto } from "../trade-record.dto";

export type TradeRecordStep = {
    version: number;
    event: string;
    at: string;
    recordedAt: string;
    factKey: string;
    details: Record<string, unknown>;
};

export type GetTradeRecordResponse = {
    record: TradeRecordDto;
    timeline: TradeRecordStep[];
};
