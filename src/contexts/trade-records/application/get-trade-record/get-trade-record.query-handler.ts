import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { TradeRecordNotFoundError } from "../trade-record-not-found.error";
import { TRADE_RECORD_RETURNS, TradeRecordReturns } from "../trade-record-returns";
import { GetTradeRecordQuery } from "./get-trade-record.query";
import type { GetTradeRecordResponse } from "./get-trade-record.response";
import type { TradeRecordDetailDao } from "./trade-record-detail.dao";

export class GetTradeRecordQueryHandler implements QueryHandler<GetTradeRecordQuery, GetTradeRecordResponse> {
    constructor(private readonly dao: TradeRecordDetailDao) {}

    subscribedTo(): string {
        return GetTradeRecordQuery.QUERY_NAME;
    }

    async handle({ tradeRecordId }: GetTradeRecordQuery): Promise<GetTradeRecordResponse> {
        const detail = await this.dao.findById(tradeRecordId);
        if (!detail) throw new TradeRecordNotFoundError(`id ${tradeRecordId}`);
        return { ...detail, record: TradeRecordReturns.showing(TRADE_RECORD_RETURNS, detail.record) };
    }
}
