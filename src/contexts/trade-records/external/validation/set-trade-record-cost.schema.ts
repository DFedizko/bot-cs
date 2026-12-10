import z from "zod";
import type { SetTradeRecordCostInput } from "../../infrastructure/controllers/set-trade-record-cost.http-controller";
import { purchaseCentsField, tradeRecordIdField } from "./trade-record.fields";

export const setTradeRecordCostSchema = z.object({
    tradeRecordId: tradeRecordIdField,
    purchaseCents: purchaseCentsField,
}) satisfies z.ZodType<SetTradeRecordCostInput>;
