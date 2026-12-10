import { Query } from "@/packages/building-blocks/query";
import type { GetTradeRecordResponse } from "./get-trade-record.response";

export class GetTradeRecordQuery extends Query<GetTradeRecordResponse> {
    static readonly QUERY_NAME = "get_trade_record";
    readonly tradeRecordId: string;

    constructor(props: { tradeRecordId: string }) {
        super();
        this.tradeRecordId = props.tradeRecordId;
    }
}
