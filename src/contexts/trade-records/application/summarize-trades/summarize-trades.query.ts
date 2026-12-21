import { Query } from "@/packages/building-blocks/query";
import type { AccountPeriod } from "../trades-period";
import type { SummarizeTradesResponse } from "./summarize-trades.response";

export class SummarizeTradesQuery extends Query<SummarizeTradesResponse> {
    static readonly QUERY_NAME = "summarize_trades";
    readonly accountId: number;
    readonly from: number;
    readonly to: number;
    readonly timeZone: string;

    constructor(props: AccountPeriod) {
        super();
        this.accountId = props.accountId;
        this.from = props.from;
        this.to = props.to;
        this.timeZone = props.timeZone;
    }
}
