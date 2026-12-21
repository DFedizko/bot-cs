import { Query } from "@/packages/building-blocks/query";
import type { AccountPeriod } from "../trades-period";
import type { ShowProfitOverTimeResponse } from "./show-profit-over-time.response";

export class ShowProfitOverTimeQuery extends Query<ShowProfitOverTimeResponse> {
    static readonly QUERY_NAME = "show_profit_over_time";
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
