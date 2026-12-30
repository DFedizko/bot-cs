import type { RarityTone } from "@/shared/model/rarity/rarity-tone";
import { toRarityTone } from "@/shared/model/rarity/to-rarity-tone";

const findTone = toRarityTone as (rarity: string | null) => RarityTone | undefined;

export const toToneOfRarity = (rarity: string | null): RarityTone | null => findTone(rarity) ?? null;
