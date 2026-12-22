import type { Currency } from "@/shared/model/currency/currency";
import type { PeriodRequest } from "../../model/period-request";

export const dashboardKey = (accountId: string, part: string, request: PeriodRequest, currency: Currency) =>
    ["dashboard", accountId, part, currency, request.key] as const;
