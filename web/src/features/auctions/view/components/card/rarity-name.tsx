import { cn } from "@/shared/lib/cn";
import { RARITY_COLORS } from "@/shared/ui/components/rarity-tile/rarity-colors";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import { toToneOfRarity } from "../../../model/card/to-tone-of-rarity";

type RarityNameProps = { details: SkinInProgress["details"]; weapon?: string | null };

const NOT_GIVEN = "Rarity not given";

export function RarityName({ details, weapon }: RarityNameProps) {
    const rarity = details?.rarity ?? null;
    const tone = toToneOfRarity(rarity);
    return (
        <span className="flex min-w-0 items-center gap-1 text-note text-muted">
            {tone && <i aria-hidden className={cn("size-2 shrink-0 rounded-full", RARITY_COLORS[tone].dot)} />}
            <span className={cn("shrink-0", tone && RARITY_COLORS[tone].text)}>{rarity ?? NOT_GIVEN}</span>
            {weapon && <span className="truncate">{weapon}</span>}
        </span>
    );
}
