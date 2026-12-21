import { mswServer } from "@/__setup__/msw-server";

export type DashboardRoute = "summary" | "profit-over-time" | "capital-forecast";

export function captureDashboardQueries(route: DashboardRoute): Array<URLSearchParams> {
    const queries: Array<URLSearchParams> = [];
    mswServer.events.on("request:start", ({ request }) => {
        const url = new URL(request.url);
        if (url.pathname.endsWith(`/trade-records/${route}`)) queries.push(url.searchParams);
    });
    return queries;
}
