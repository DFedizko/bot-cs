import type { Container } from "inversify";
import { CLOCK, HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import {
    CAPITAL_FORECAST_CONTROLLER,
    PROFIT_OVER_TIME_CONTROLLER,
    TRADES_SUMMARY_CONTROLLER,
} from "@/contexts/trade-records/external/di/trade-records-dashboard.identifiers";
import { ACCOUNT_ID } from "../../../domain/trade-record/__builders__/trade-record-history.builder";

const DASHBOARD_CONTROLLERS = [TRADES_SUMMARY_CONTROLLER, PROFIT_OVER_TIME_CONTROLLER, CAPITAL_FORECAST_CONTROLLER];

export const DASHBOARD_NOW = Date.parse("2026-12-18T12:00:00.000Z");
export const PERIOD = { from: "2026-12-01T00:00:00.000Z", to: "2026-12-15T00:00:00.000Z", timeZone: "UTC" };

export type DashboardResponse = { status: number; body: Record<string, unknown> };

export const dashboardPath = (route: string, query: Record<string, string>, accountId = ACCOUNT_ID): string =>
    `/accounts/${accountId}/trade-records/${route}?${new URLSearchParams(query)}`;

export const askDashboard = async (container: Container, path: string): Promise<DashboardResponse> => {
    container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(DASHBOARD_NOW));
    jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    await Promise.all(DASHBOARD_CONTROLLERS.map((id) => container.getAsync(id)));
    const port = listenOnAnyPort(container.get(HTTP_SERVER));
    const response = await fetch(`http://localhost:${port}${path}`);
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
};
