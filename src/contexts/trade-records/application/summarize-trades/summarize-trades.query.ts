import { Query } from "@/packages/building-blocks/query";
import type { DashboardOptions } from "../trades-period";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { SummarizeTradesResponse } from "./summarize-trades.response";

export class SummarizeTradesQuery extends Query<SummarizeTradesResponse> {
    static readonly QUERY_NAME = "summarize_trades";
    readonly accountId: number;
    readonly from: number;
    readonly to: number;
    readonly timeZone: string;
    readonly currency?: UserCurrency;

    constructor(props: DashboardOptions) {
        super();
        this.accountId = props.accountId;
        this.from = props.from;
        this.to = props.to;
        this.timeZone = props.timeZone;
        this.currency = props.currency;
    }
}
