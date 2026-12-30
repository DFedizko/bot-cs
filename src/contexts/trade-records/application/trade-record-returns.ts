import { CycleReturn } from "../domain/trade-metrics/cycle-return";
import type { TradeRecordDto, TradeRecordReading } from "./trade-record.dto";

export const TRADE_RECORD_RETURNS = ["dailyReturn", "annualizedReturn"] as const;

export type TradeRecordReturn = (typeof TRADE_RECORD_RETURNS)[number];

export class TradeRecordReturns {
    private static readonly DAILY: TradeRecordReturn = "dailyReturn";
    private static readonly ANNUALIZED: TradeRecordReturn = "annualizedReturn";

    static showing(
        include: readonly TradeRecordReturn[],
        { dailyReturnPpm, ...record }: TradeRecordReading,
    ): Omit<TradeRecordDto, "rarePatterns"> {
        return {
            ...record,
            ...(include.includes(TradeRecordReturns.DAILY) && { dailyReturnPpm }),
            ...(include.includes(TradeRecordReturns.ANNUALIZED) && {
                annualizedReturnPpm: TradeRecordReturns.annualize(dailyReturnPpm),
            }),
        };
    }

    private static annualize(dailyReturnPpm: number | null): number | null {
        return dailyReturnPpm === null ? null : CycleReturn.ofDaily(dailyReturnPpm).toAnnualizedPartsPerMillion();
    }
}
