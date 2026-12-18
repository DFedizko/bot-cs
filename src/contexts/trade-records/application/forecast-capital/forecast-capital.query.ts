import { Query } from "@/packages/building-blocks/query";
import type { AccountPeriod } from "../trades-period";
import type { ForecastCapitalResponse } from "./forecast-capital.response";

export const FORECAST_MONTHS = [3, 6, 12, 24] as const;

export type ForecastMonths = (typeof FORECAST_MONTHS)[number];

export const DEFAULT_FORECAST_MONTHS: ForecastMonths = 12;

export type ForecastCapitalOptions = AccountPeriod & {
    months?: ForecastMonths;
};

export class ForecastCapitalQuery extends Query<ForecastCapitalResponse> {
    static readonly QUERY_NAME = "forecast_capital";
    readonly accountId: number;
    readonly from: number;
    readonly to: number;
    readonly timeZone: string;
    readonly months?: ForecastMonths;

    constructor(props: ForecastCapitalOptions) {
        super();
        this.accountId = props.accountId;
        this.from = props.from;
        this.to = props.to;
        this.timeZone = props.timeZone;
        this.months = props.months;
    }
}
