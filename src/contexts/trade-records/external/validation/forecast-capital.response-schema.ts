import z from "zod";
import { ForecastGap } from "../../domain/trade-metrics/capital-forecast";
import type { ForecastCapitalResponse } from "../../application/forecast-capital/forecast-capital.response";
import { CAPITAL_FORECAST_EXAMPLE as EXAMPLE } from "../../infrastructure/docs/dashboard.example";
import { shownCurrencyField } from "./trade-record.fields";

const [FIRST_BAR] = EXAMPLE.bars;

const wholeNumber = (description: string, example: number | null | undefined) =>
    z
        .number()
        .int()
        .meta({ description, examples: [example] });

const barSchema = z
    .object({
        month: z
            .string()
            .meta({ description: "The forecast month, in the asked time zone", examples: [FIRST_BAR?.month] }),
        monthsAhead: z
            .number()
            .int()
            .positive()
            .meta({ description: "How many months from now", examples: [FIRST_BAR?.monthsAhead] }),
        capitalCents: wholeNumber(
            "The expected capital at the end of the month, in coin cents, or in the minor units of the asked currency",
            FIRST_BAR?.capitalCents,
        ),
        profitCents: wholeNumber(
            "The expected capital over the starting capital, in coin cents, or in the minor units of the asked currency",
            FIRST_BAR?.profitCents,
        ),
    })
    .meta({ examples: [FIRST_BAR] });

export const forecastCapitalResponseSchema = z
    .object({
        freeBalanceCents: wholeNumber(
            "The account's CSGOEmpire balance free to spend: the total less the money reserved for pending withdrawals, which open trades already hold, and for leading bids, which are left out until won; in coin cents, or in the minor units of the asked currency",
            EXAMPLE.freeBalanceCents,
        ),
        openTradesCostCents: wholeNumber(
            "The cost of the account's open trades, in coin cents, or in the minor units of the asked currency",
            EXAMPLE.openTradesCostCents,
        ),
        startingCapitalCents: wholeNumber(
            "The free balance plus the open trades: what the forecast compounds, in coin cents, or in the minor units of the asked currency",
            EXAMPLE.startingCapitalCents,
        ),
        dailyReturnPpm: wholeNumber(
            "The period's average daily return, in parts per million",
            EXAMPLE.dailyReturnPpm,
        ).nullable(),
        monthlyGrowthPpm: wholeNumber(
            "The daily return compounded over an average month (365/12 days), in parts per million",
            EXAMPLE.monthlyGrowthPpm,
        ).nullable(),
        bars: z.array(barSchema).meta({ description: "One bar per future month; empty when there is no forecast" }),
        gap: z
            .enum(ForecastGap)
            .nullable()
            .meta({
                description:
                    "Why there is no forecast: no_credited_trade_with_cost or unknown_cycle_time; null when there is one",
                examples: [ForecastGap.NO_CREDITED_TRADE_WITH_COST],
            }),
        currency: shownCurrencyField,
    })
    .meta({ examples: [EXAMPLE] }) satisfies z.ZodType<ForecastCapitalResponse>;
