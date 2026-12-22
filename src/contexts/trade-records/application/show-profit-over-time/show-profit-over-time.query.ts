import { Query } from "@/packages/building-blocks/query";
import type { DashboardOptions } from "../trades-period";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { ShowProfitOverTimeResponse } from "./show-profit-over-time.response";

export class ShowProfitOverTimeQuery extends Query<ShowProfitOverTimeResponse> {
    static readonly QUERY_NAME = "show_profit_over_time";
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
