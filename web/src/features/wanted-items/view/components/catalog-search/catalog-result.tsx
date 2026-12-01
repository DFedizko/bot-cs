import { RARITY_COLORS, RarityTile, RarityTileImage } from "@/shared/ui/components/rarity-tile";
import { CommandItem } from "@/shared/ui/components/command";
import { WearPill } from "@/shared/ui/components/wear-pill";
import type { CatalogItemView } from "../../../model/catalog-item-view";
import type { CatalogRowSlot } from "../../../model/catalog-row";
import { WantedItemTags } from "../wanted-item-tags";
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
            aria-label={item.name}
            aria-posinset={slot.index + FIRST_POSITION}
            aria-setsize={total}
            onSelect={onChoose}
            onPointerMove={() => onActivate(slot.index)}
            style={catalogRowPosition(slot)}
            className="absolute inset-x-1 top-0 gap-3 p-2"
        >
            <RarityTile tone={item.tone} className="size-12 shrink-0 rounded-md">
                <RarityTileImage src={item.imageUrl} size={RESULT_IMAGE_SIZE} className="size-11" />
            </RarityTile>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
                <HighlightedName name={item.name} query={query} />
                <span className="flex items-center gap-2 text-xs">
                    <span className={RARITY_COLORS[item.tone].text}>
                        {item.rarity} · {item.weapon}
                    </span>
                    <WantedItemTags stattrak={item.stattrak} souvenir={item.souvenir} />
                </span>
            </span>
            {item.wear && <WearPill>{item.wear}</WearPill>}
        </CommandItem>
    );
}
