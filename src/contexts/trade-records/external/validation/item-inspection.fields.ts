import z from "zod";
import {
    ITEM_INSPECTION_EXAMPLE as EXAMPLE,
    RARE_PATTERNS_EXAMPLE,
} from "../../infrastructure/docs/item-inspection.example";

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
    paintIndex: z
        .number()
        .int()
        .nullable()
        .meta({
            description: `The id of the item's skin (its paint index), read from its Steam certificate, ${UNKNOWN}`,
            examples: [EXAMPLE.paintIndex, null],
        }),
    rarePatterns: z.array(z.string()).meta({
        description:
            "The names of the rare patterns collectors give this pattern number on this skin, the best first. The ranking is the collectors' opinion. Empty when no list the bot knows names it or the pattern number is unknown, which doesn't mean the item isn't rare",
        examples: [RARE_PATTERNS_EXAMPLE, []],
    }),
};
