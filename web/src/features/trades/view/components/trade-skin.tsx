import { RARITY_COLORS, RarityTile, RarityTileImage } from "@/shared/ui/components/rarity-tile";
import { ItemTag } from "@/shared/ui/components/item-tag";
import { cn } from "@/shared/lib/cn";
import type { TradeRow } from "../../model/trade-row";

type TradeSkinProps = Pick<TradeRow, "name" | "imageUrl" | "rarityName" | "tone" | "phase"> & {
    className?: string;
    nameClassName?: string;
};

const SKIN_IMAGE_SIZE = 128;

export function TradeSkin({ name, imageUrl, rarityName, tone, phase, className, nameClassName }: TradeSkinProps) {
    return (
        <span className={cn("flex items-center gap-3", className)}>
            <RarityTile tone={tone} className="size-10 shrink-0 rounded-sm">
                <RarityTileImage src={imageUrl} size={SKIN_IMAGE_SIZE} className="size-9" />
            </RarityTile>
            <span className="flex min-w-0 flex-col">
                <span className={cn("truncate text-ink", nameClassName)}>{name}</span>
                <span className="flex items-center gap-2 empty:hidden">
                    {rarityName && (
                        <span className={cn("text-helper", tone ? RARITY_COLORS[tone].text : "text-muted")}>
                            {rarityName}
                        </span>
                    )}
                    {phase && <ItemTag kind="phase">{phase}</ItemTag>}
                </span>
            </span>
        </span>
    );
}
