import { botApiHttp } from "@/__mocks__/bot-api-failure.mock";
import { capitalForecastBodyMock } from "./capital-forecast-body.mock";
import type { CapitalForecastBody } from "./capital-forecast-body.mock";
import { profitOverTimeBodyMock } from "./profit-over-time-body.mock";
import type { ProfitOverTimeBody } from "./profit-over-time-body.mock";
import { tradesSummaryBodyMock } from "./trades-summary-body.mock";
import type { TradesSummaryBody } from "./trades-summary-body.mock";

export type DashboardMockBodies = {
    summary?: Partial<TradesSummaryBody>;
    profit?: Partial<ProfitOverTimeBody>;
    forecast?: Partial<CapitalForecastBody>;
};

export const dashboardMock = ({ summary, profit, forecast }: DashboardMockBodies = {}) => [
    botApiHttp.get("/accounts/{accountId}/trade-records/summary", ({ response }) =>
        response(200).json(tradesSummaryBodyMock(summary)),
    ),
    botApiHttp.get("/accounts/{accountId}/trade-records/profit-over-time", ({ response }) =>
        response(200).json(profitOverTimeBodyMock(profit)),
    ),
    botApiHttp.get("/accounts/{accountId}/trade-records/capital-forecast", ({ response }) =>
        response(200).json(capitalForecastBodyMock(forecast)),
    ),
];
