import z from "zod";
import { BucketSize } from "../../application/time-bucket";
import type { ShowProfitOverTimeResponse } from "../../application/show-profit-over-time/show-profit-over-time.response";
import { PROFIT_OVER_TIME_EXAMPLE as EXAMPLE } from "../../infrastructure/docs/dashboard.example";
import { shownCurrencyField } from "./trade-record.fields";

const [FIRST_BUCKET] = EXAMPLE.buckets;

const bucketSchema = z
    .object({
        bucket: z.string().meta({
            description:
                "The local start of the bucket: 2026-11-01T13:00 (hour), 2026-11-01 (day), 2026-11 (month) or 2026 (year)",
            examples: [FIRST_BUCKET?.bucket],
        }),
        profitCents: z
            .number()
            .int()
            .meta({
                description:
                    "The realized profit credited in the bucket, in coin cents, or in the minor units of the asked currency; 0 when none",
                examples: [FIRST_BUCKET?.profitCents],
            }),
    })
    .meta({ examples: [FIRST_BUCKET] });

export const profitOverTimeResponseSchema = z
    .object({
        bucketSize: z.enum(BucketSize).meta({
            description: "The size of each bucket, picked from the period's length",
            examples: [EXAMPLE.bucketSize],
        }),
        timeZone: z.string().meta({ description: "The time zone the buckets follow", examples: [EXAMPLE.timeZone] }),
        buckets: z.array(bucketSchema).meta({ description: "Every bucket of the period, oldest first, with no gaps" }),
        currency: shownCurrencyField,
    })
    .meta({ examples: [EXAMPLE] }) satisfies z.ZodType<ShowProfitOverTimeResponse>;
