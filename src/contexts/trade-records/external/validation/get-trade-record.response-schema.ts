import z from "zod";
import {
    CREDITED_STEP_EXAMPLE,
    DESCRIBED_STEP_EXAMPLE,
    OPENED_STEP_EXAMPLE,
    TRADE_RECORD_EXAMPLE,
} from "../../infrastructure/docs/trade-record.example";
import { tradeRecordSchema } from "./trade-record.response-schema";

const stepSchema = z
    .object({
        version: z
            .number()
            .int()
            .meta({
                description: "The event's version in the record's stream, from 1",
                examples: [OPENED_STEP_EXAMPLE.version],
            }),
        event: z
            .string()
            .meta({ description: "What happened, as the domain event's name", examples: [OPENED_STEP_EXAMPLE.event] }),
        at: z.iso.datetime().meta({
            description: "When it happened, as CSGOEmpire or Steam reported it",
            examples: [OPENED_STEP_EXAMPLE.at],
        }),
        recordedAt: z.iso
            .datetime()
            .meta({ description: "When the bot recorded it", examples: [OPENED_STEP_EXAMPLE.recordedAt] }),
        factKey: z
            .string()
            .meta({ description: "The fact that recorded the step", examples: [OPENED_STEP_EXAMPLE.factKey] }),
        details: z
            .record(z.string(), z.unknown())
            .meta({ description: "The event's data", examples: [OPENED_STEP_EXAMPLE.details] }),
    })
    .meta({ examples: [OPENED_STEP_EXAMPLE] });

export const getTradeRecordResponseSchema = z
    .object({
        record: tradeRecordSchema,
        timeline: z.array(stepSchema).meta({ description: "The record's story, in the order the bot recorded it" }),
    })
    .meta({
        examples: [
            {
                record: TRADE_RECORD_EXAMPLE,
                timeline: [OPENED_STEP_EXAMPLE, DESCRIBED_STEP_EXAMPLE, CREDITED_STEP_EXAMPLE],
            },
        ],
    });
