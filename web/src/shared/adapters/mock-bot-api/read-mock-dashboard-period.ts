import type { MockDashboardPeriod } from "./mock-dashboard";

const DEFAULT_TIME_ZONE = "UTC";

export const readMockDashboardPeriod = (
    accountId: string,
    read: (key: "from" | "to" | "timeZone") => string | null,
): MockDashboardPeriod => ({
    accountId,
    from: Date.parse(read("from") ?? ""),
    to: Date.parse(read("to") ?? ""),
    timeZone: read("timeZone") ?? DEFAULT_TIME_ZONE,
});
