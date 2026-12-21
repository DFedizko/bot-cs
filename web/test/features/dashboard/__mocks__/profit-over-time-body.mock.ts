import type { paths } from "@/shared/api/bot-api";

export type ProfitOverTimeBody =
    paths["/accounts/{accountId}/trade-records/profit-over-time"]["get"]["responses"][200]["content"]["application/json"];

export const profitOverTimeBodyMock = (overrides: Partial<ProfitOverTimeBody> = {}) =>
    ({
        bucketSize: "day",
        timeZone: "America/Sao_Paulo",
        buckets: [
            { bucket: "2026-12-01", profitCents: 1_250 },
            { bucket: "2026-12-02", profitCents: 0 },
            { bucket: "2026-12-03", profitCents: -300 },
        ],
        ...overrides,
    }) satisfies ProfitOverTimeBody;
