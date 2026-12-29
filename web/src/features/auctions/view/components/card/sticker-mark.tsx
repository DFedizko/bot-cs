import type { CSSProperties } from "react";
import { cn } from "@/shared/lib/cn";
import { RarityTileImage } from "@/shared/ui/components/rarity-tile";
import type { StickerDetails } from "../../../model/activity/item-details";
import { describeSticker } from "../../../model/card/describe-sticker";

type StickerMarkProps = { sticker: StickerDetails; hasName?: boolean };

const IMAGE_SIZE = 96;
const FULL = 100;

const fillTo = (wear: number) => ({ "--fill": FULL * (1 - wear) }) as CSSProperties;

export function StickerMark({ sticker, hasName = false }: StickerMarkProps) {
    const { name, imageUrl, wear } = sticker;
    const condition = describeSticker(sticker);
    return (
        <li className="flex min-w-0 items-center gap-2" title={hasName ? undefined : `${name}, ${condition}`}>
            <span className="flex shrink-0 flex-col items-center gap-px">
                <RarityTileImage src={imageUrl} size={IMAGE_SIZE} className={hasName ? "size-8" : "size-5"} />
                {wear !== null && (
                    <i aria-hidden className="h-px w-full overflow-hidden rounded-full bg-line-strong">
                        <i style={fillTo(wear)} className="block h-full line-fill bg-faint" />
                    </i>
                )}
            </span>
            <span className={cn("flex min-w-0 flex-col gap-1", !hasName && "sr-only")}>
                <span className="truncate text-field-label text-ink">{name}</span>
                <span className="text-note text-muted">{condition}</span>
            </span>
        </li>
    );
}
