import type { paths } from "@/shared/api/bot-api";

type BodyOf<TPath extends keyof paths> = paths[TPath] extends {
    get: { responses: { 200: { content: { "application/json": infer TBody } } } };
}
    ? TBody
    : never;

export type MockTradesSummary = BodyOf<"/accounts/{accountId}/trade-records/summary">;
export type MockProfitTimeline = BodyOf<"/accounts/{accountId}/trade-records/profit-over-time">;
export type MockCapitalForecast = BodyOf<"/accounts/{accountId}/trade-records/capital-forecast">;
export type MockDashboardPeriod = { accountId: string; from: number; to: number; timeZone: string };
