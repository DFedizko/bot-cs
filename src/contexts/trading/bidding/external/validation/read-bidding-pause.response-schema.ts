import z from "zod";
import type { ReadBiddingPauseResponse } from "../../application/read-bidding-pause/read-bidding-pause.response";
import { BIDDING_PAUSED } from "../../infrastructure/docs/bidding-pause.example";

export const readBiddingPauseResponseSchema = z
    .object({
        paused: z
            .boolean()
            .meta({ description: "Whether the bot ignores new items", examples: [BIDDING_PAUSED.paused] }),
        since: z
            .number()
            .int()
            .nullable()
            .meta({
                description: "When the pause began, in epoch milliseconds; null when it isn't paused or isn't known",
                examples: [BIDDING_PAUSED.since],
            }),
    })
    .meta({ examples: [BIDDING_PAUSED] }) satisfies z.ZodType<ReadBiddingPauseResponse>;
