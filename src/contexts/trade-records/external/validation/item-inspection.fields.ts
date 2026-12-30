import z from "zod";
import { ITEM_INSPECTION_EXAMPLE as EXAMPLE } from "../../infrastructure/docs/item-inspection.example";

const UNKNOWN = "null until the bot reads it from Steam, or when Steam doesn't show it; older trades stay null";

export const itemInspectionFields = {
    patternNumber: z
        .number()
        .int()
        .nullable()
        .meta({
            description: `The item's pattern number (its paint seed), as Steam shows it, ${UNKNOWN}`,
            examples: [EXAMPLE.patternNumber, null],
        }),
    fullFloat: z
        .number()
        .nullable()
        .meta({
            description: `The item's full float, as Steam shows it, next to the rounded one of wearFloat, ${UNKNOWN}`,
            examples: [EXAMPLE.fullFloat, null],
        }),
    paintIndex: z
        .number()
        .int()
        .nullable()
        .meta({
            description: `The id of the item's skin (its paint index), read from its Steam certificate, ${UNKNOWN}`,
            examples: [EXAMPLE.paintIndex, null],
        }),
};
