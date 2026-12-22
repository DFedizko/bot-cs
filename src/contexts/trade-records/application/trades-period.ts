import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";

export type TradesPeriod = {
    from: number;
    to: number;
    timeZone: string;
};

export type AccountPeriod = TradesPeriod & {
    accountId: number;
};

export type DashboardOptions = AccountPeriod & {
    currency?: UserCurrency;
};
