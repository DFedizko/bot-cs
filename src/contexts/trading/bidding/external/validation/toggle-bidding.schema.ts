import z from "zod";
import type { ToggleBiddingInput } from "../../infrastructure/controllers/toggle-bidding.http-controller";
import { BIDDING_PAUSED } from "../../infrastructure/docs/bidding-pause.example";
import { accountIdField } from "./wanted-item.fields";

export const toggleBiddingSchema = z.object({
    accountId: accountIdField,
    paused: z.boolean().meta({
        description: "true to ignore every new item, false to look at new items again",
        examples: [BIDDING_PAUSED.paused],
    }),
}) satisfies z.ZodType<ToggleBiddingInput>;
