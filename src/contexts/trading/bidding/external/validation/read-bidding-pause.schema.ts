import z from "zod";
import type { ReadBiddingPauseInput } from "../../infrastructure/controllers/read-bidding-pause.http-controller";
import { accountIdField } from "./wanted-item.fields";

export const readBiddingPauseSchema = z.object({
    accountId: accountIdField,
}) satisfies z.ZodType<ReadBiddingPauseInput>;
