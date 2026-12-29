import { RARITY_COLORS, RarityTile, RarityTileImage } from "@/shared/ui/components/rarity-tile";
import { cn } from "@/shared/lib/cn";
import type { TradeRow } from "../../model/trade-row";

type TradeSkinProps = Pick<TradeRow, "name" | "imageUrl" | "rarityName" | "tone"> & {
    className?: string;
    nameClassName?: string;
};

const SKIN_IMAGE_SIZE = 128;

export function TradeSkin({ name, imageUrl, rarityName, tone, className, nameClassName }: TradeSkinProps) {
    return (
        <span className={cn("flex items-center gap-3", className)}>
            <RarityTile tone={tone} className="size-10 shrink-0 rounded-sm">
                <RarityTileImage src={imageUrl} size={SKIN_IMAGE_SIZE} className="size-9" />
            </RarityTile>
            <span className="flex min-w-0 flex-col">
                <span className={cn("truncate text-ink", nameClassName)}>{name}</span>
                {rarityName && (
                    <span className={cn("text-helper", tone ? RARITY_COLORS[tone].text : "text-muted")}>
                        {rarityName}
                    </span>
                )}
            </span>
        </span>
    );
}
