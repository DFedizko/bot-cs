export type CreditedTradeReading = {
    costCents: number | null;
    profitCents: number | null;
    cycleTimeMs: number | null;
    creditedAt: number;
};

export type OpenTradesReading = {
    costCents: number;
    withoutCost: number;
};

export type CreditPeriod = {
    from: number;
    to: number;
};

export interface TradesPerformanceDao {
    listCredited(accountId: number, period: CreditPeriod): Promise<CreditedTradeReading[]>;
    sumOpenTrades(accountId: number): Promise<OpenTradesReading>;
}
