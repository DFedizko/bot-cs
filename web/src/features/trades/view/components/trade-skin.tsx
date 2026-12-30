import { RARITY_COLORS, RarityTile, RarityTileImage } from "@/shared/ui/components/rarity-tile";
import { ItemTag } from "@/shared/ui/components/item-tag";
import { cn } from "@/shared/lib/cn";
import type { TradeRow } from "../../model/trade-row";
import { TradeRarePatterns } from "./trade-rare-patterns";

type TradeSkinProps = {
    row: TradeRow;
    className?: string;
    nameClassName?: string;
};

const SKIN_IMAGE_SIZE = 128;

export function TradeSkin({ row, className, nameClassName }: TradeSkinProps) {
    const { name, imageUrl, rarityName, tone, phase, patternNumber, rarePatterns } = row;
    return (
        <span className={cn("flex items-center gap-3", className)}>
            <RarityTile tone={tone} className="size-10 shrink-0 rounded-sm">
                <RarityTileImage src={imageUrl} size={SKIN_IMAGE_SIZE} className="size-9" />
            </RarityTile>
            <span className="flex min-w-0 flex-col">
                <span className={cn("truncate text-ink", nameClassName)}>{name}</span>
                <span className="flex flex-wrap items-center gap-2 empty:hidden">
                    {rarityName && (
                        <span className={cn("text-helper", tone ? RARITY_COLORS[tone].text : "text-muted")}>
                            {rarityName}
                        </span>
                    )}
                    {phase && <ItemTag kind="phase">{phase}</ItemTag>}
                    <TradeRarePatterns rarePatterns={rarePatterns} patternNumber={patternNumber} />
                </span>
            </span>
        </span>
    );
}
