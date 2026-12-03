import z from "zod";
import type {
    ByMykelItemEntry,
    ByMykelTradableRarityId,
} from "../../infrastructure/http/bymykel/types/bymykel-item-entry";

const RARITY_IDS = [
    "rarity_common",
    "rarity_common_highlight",
    "rarity_rare",
    "rarity_mythical",
    "rarity_legendary",
    "rarity_ancient",
    "rarity_contraband",
    "rarity_rare_character",
    "rarity_mythical_character",
    "rarity_legendary_character",
    "rarity_ancient_character",
] as const satisfies readonly ByMykelTradableRarityId[];

export const byMykelItemEntrySchema = z.object({
    market_hash_name: z.string().trim().min(1),
    name: z.string().min(1),
    rarity: z.object({ id: z.enum(RARITY_IDS) }).optional(),
    image: z.url(),
}) satisfies z.ZodType<ByMykelItemEntry>;
