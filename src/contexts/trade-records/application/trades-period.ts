export type TradesPeriod = {
    from: number;
    to: number;
    timeZone: string;
};

export type AccountPeriod = TradesPeriod & {
    accountId: number;
};
