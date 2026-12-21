import { screen } from "@testing-library/react";
import type { FakeCalendarOptions } from "@/__fakes__/create-fake-user-calendar";
import { renderApp } from "@/__builders__/render-app";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { dashboardMock } from "@/features/dashboard/__mocks__/dashboard.mock";
import type { DashboardMockBodies } from "@/features/dashboard/__mocks__/dashboard.mock";

export const DASHBOARD_PATH = "/accounts/6528461/dashboard";

export type DashboardRender = { search?: string; bodies?: DashboardMockBodies; calendar?: FakeCalendarOptions };

export const cardOf = (label: string) => screen.getByRole("article", { name: label });

export async function renderDashboard({ search = "", bodies, calendar }: DashboardRender = {}) {
    mswServer.use(...dashboardMock(bodies), ...mockBotApiMock());
    const rendered = renderApp(`${DASHBOARD_PATH}${search}`, { calendar });
    await screen.findByRole("article", { name: "Credited trades" });
    return rendered;
}
