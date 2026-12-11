import z from "zod";
import type { GetTradeRecordInput } from "../../infrastructure/controllers/get-trade-record.http-controller";
import { tradeRecordIdField } from "./trade-record.fields";

export const getTradeRecordSchema = z.object({
    tradeRecordId: tradeRecordIdField,
}) satisfies z.ZodType<GetTradeRecordInput>;
