import z from "zod";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import type { ByMykelRarityId } from "../../infrastructure/http/bymykel/types/bymykel-skin";
import type { ByMykelSkinEntry } from "../../infrastructure/http/bymykel/types/bymykel-skin-entry";

const RARITY_IDS = [
    "rarity_common_weapon",
    "rarity_uncommon_weapon",
    "rarity_rare_weapon",
    "rarity_mythical_weapon",
    "rarity_legendary_weapon",
    "rarity_ancient_weapon",
    "rarity_ancient",
    "rarity_contraband_weapon",
] as const satisfies readonly ByMykelRarityId[];

const named = z.object({ name: z.string().min(1) });

export const byMykelSkinEntrySchema = z.object({
    market_hash_name: z.string().trim().min(1),
    name: z.string().min(1),
    weapon: named,
    pattern: named.optional(),
    wear: z.object({ name: z.enum(WearName) }).optional(),
    stattrak: z.boolean(),
    souvenir: z.boolean().optional(),
    phase: z.enum(DopplerPhase).optional(),
    rarity: z.object({ id: z.enum(RARITY_IDS) }),
    image: z.url(),
}) satisfies z.ZodType<ByMykelSkinEntry>;
