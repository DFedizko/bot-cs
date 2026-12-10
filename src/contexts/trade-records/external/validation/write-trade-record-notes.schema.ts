import z from "zod";
import type { WriteTradeRecordNotesInput } from "../../infrastructure/controllers/write-trade-record-notes.http-controller";
import { notesField, tradeRecordIdField } from "./trade-record.fields";

export const writeTradeRecordNotesSchema = z.object({
    tradeRecordId: tradeRecordIdField,
    notes: notesField,
}) satisfies z.ZodType<WriteTradeRecordNotesInput>;
