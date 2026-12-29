import type { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import type { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import type { ByMykelRarityId } from "./bymykel-skin";

type Named<TName extends string = string> = { name: TName };

export type ByMykelSkinEntry = {
    market_hash_name: string;
    name: string;
    weapon: Named;
    pattern?: Named;
    wear?: Named<WearName>;
    stattrak: boolean;
    souvenir?: boolean;
    phase?: DopplerPhase;
    rarity: { id: ByMykelRarityId };
    image: string;
};
