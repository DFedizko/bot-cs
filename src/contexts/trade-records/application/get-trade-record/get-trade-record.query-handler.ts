import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { RarePatternLookup } from "@/contexts/catalog";
import { TradeRecordNotFoundError } from "../trade-record-not-found.error";
import { TRADE_RECORD_RETURNS, TradeRecordReturns } from "../trade-record-returns";
import { GetTradeRecordQuery } from "./get-trade-record.query";
import type { GetTradeRecordResponse } from "./get-trade-record.response";
import type { TradeRecordDetailDao } from "./trade-record-detail.dao";

export class GetTradeRecordQueryHandler implements QueryHandler<GetTradeRecordQuery, GetTradeRecordResponse> {
    constructor(
        private readonly dao: TradeRecordDetailDao,
        private readonly rarePatterns: RarePatternLookup,
    ) {}

    subscribedTo(): string {
        return GetTradeRecordQuery.QUERY_NAME;
    }

    async handle({ tradeRecordId }: GetTradeRecordQuery): Promise<GetTradeRecordResponse> {
        const detail = await this.dao.findById(tradeRecordId);
        if (!detail) throw new TradeRecordNotFoundError(`id ${tradeRecordId}`);
        const record = {
            ...TradeRecordReturns.showing(TRADE_RECORD_RETURNS, detail.record),
            rarePatterns: this.rarePatterns.findNames(detail.record),
        };
        return { ...detail, record };
    }
}
