import { RARITY_COLORS, RarityTile, RarityTileImage } from "@/shared/ui/components/rarity-tile";
import { CommandItem } from "@/shared/ui/components/command";
import { WearPill } from "@/shared/ui/components/wear-pill";
import { cn } from "@/shared/lib/cn";
import { describeCatalogResult } from "../../../model/describe-catalog-result";
import type { CatalogItemView } from "../../../model/catalog-item-view";
import type { CatalogRowSlot } from "../../../model/catalog-row";
import { WantedItemTags } from "../wanted-item-tags";
import { AddedMark } from "./added-mark";
import { catalogRowPosition } from "./catalog-row-position";
import { HighlightedName } from "./highlighted-name";

const RESULT_IMAGE_SIZE = 96;
const FIRST_POSITION = 1;

type CatalogResultProps = {
    item: CatalogItemView;
    slot: CatalogRowSlot;
    total: number;
    query: string;
    onChoose: (name: string) => void;
    onActivate: (index: number) => void;
};

export function CatalogResult({ item, slot, total, query, onChoose, onActivate }: CatalogResultProps) {
    return (
        <CommandItem
            value={item.name}
            aria-label={describeCatalogResult(item.name, item.added)}
            aria-posinset={slot.index + FIRST_POSITION}
            aria-setsize={total}
            onSelect={onChoose}
            onMouseMove={() => onActivate(slot.index)}
            style={catalogRowPosition(slot)}
            className="absolute inset-x-1 top-0 gap-3 p-2"
        >
            <RarityTile tone={item.tone} className="size-12 shrink-0 rounded-md">
                <RarityTileImage src={item.imageUrl} size={RESULT_IMAGE_SIZE} className="size-11" />
            </RarityTile>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
                <HighlightedName name={item.name} query={query} />
                <span
                    className={cn(
                        "flex min-w-0 items-center gap-2 text-xs",
                        item.wear && !item.phase && "max-sm:w-3/5",
                    )}
                >
                    <span className={cn("flex min-w-0 items-center gap-2", item.added && "max-sm:hidden")}>
                        <span className={cn("truncate", item.tone ? RARITY_COLORS[item.tone].text : "text-muted")}>
                            {item.caption}
                        </span>
                        <WantedItemTags stattrak={item.stattrak} souvenir={item.souvenir} phase={item.phase} />
                    </span>
                    {item.added && <AddedMark mark={item.added} />}
                </span>
            </span>
            {item.wear && (
                <WearPill
                    className={cn("max-sm:absolute max-sm:right-2 max-sm:bottom-2", item.phase && "max-sm:hidden")}
                >
                    {item.wear}
                </WearPill>
            )}
        </CommandItem>
    );
}
