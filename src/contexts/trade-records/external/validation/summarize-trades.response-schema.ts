import z from "zod";
import type { SummarizeTradesResponse } from "../../application/summarize-trades/summarize-trades.response";
import { TRADES_SUMMARY_EXAMPLE as EXAMPLE } from "../../infrastructure/docs/dashboard.example";
import { shownCurrencyField } from "./trade-record.fields";

const count = (description: string, example: number) =>
    z
        .number()
        .int()
        .nonnegative()
        .meta({ description, examples: [example] });
const whole = (description: string, example: number | null) =>
    z
        .number()
        .int()
        .meta({ description, examples: [example] });

export const summarizeTradesResponseSchema = z
    .object({
        creditedTrades: count("How many trades of the account were credited in the period", EXAMPLE.creditedTrades),
        tradesWithoutCost: count(
            "How many of them have an unknown cost: counted here, left out of every amount and average",
            EXAMPLE.tradesWithoutCost,
        ),
        totalProfitCents: whole(
            "The realized profit of the period, in coin cents, or in the minor units of the asked currency",
            EXAMPLE.totalProfitCents,
        ),
        averageReturnBps: whole(
            "The overall return, total profit over total cost, in basis points; null without a known cost",
            EXAMPLE.averageReturnBps,
        ).nullable(),
        averageCycleTimeMs: whole(
            "The average time from the purchase to the credit, weighted by cost, in milliseconds",
            EXAMPLE.averageCycleTimeMs,
        ).nullable(),
        averageDailyReturnPpm: whole(
            "The return of the trades with a known cycle time, compounded over their average cycle time into a daily return, in parts per million",
            EXAMPLE.averageDailyReturnPpm,
        ).nullable(),
        openTradesCostCents: whole(
            "The cost of the account's trades neither credited nor cancelled, disputed or reversed, whatever the period, in coin cents, or in the minor units of the asked currency",
            EXAMPLE.openTradesCostCents,
        ),
        openTradesWithoutCost: count("How many open trades have an unknown cost", EXAMPLE.openTradesWithoutCost),
        currency: shownCurrencyField,
    })
    .meta({ examples: [EXAMPLE] }) satisfies z.ZodType<SummarizeTradesResponse>;
