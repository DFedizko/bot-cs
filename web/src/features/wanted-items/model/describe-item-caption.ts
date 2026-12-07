import type { Rarity } from "@/shared/model/rarity/rarity";

const SEPARATOR = " · ";

export const describeItemCaption = (rarity: Rarity | null, kind: string) =>
    rarity ? `${rarity}${SEPARATOR}${kind}` : kind;
