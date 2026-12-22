import { toRarityTone } from "@/shared/model/rarity/to-rarity-tone";
import type { CatalogItem } from "./catalog-item";
import type { CatalogItemView } from "./catalog-item-view";
import { describeItemCaption } from "./describe-item-caption";
import { toAddedMark } from "./to-added-mark";
import { toItemKind } from "./to-item-kind";
import type { WantedItem } from "./wanted-item";

const WEAR_SUFFIX = /\s\([^()]*\)$/;

export const toCatalogItemView = (item: CatalogItem, wanted?: WantedItem): CatalogItemView => {
    const kind = toItemKind({ name: item.marketHashName, type: item.type, weapon: item.weapon });
    return {
        name: item.marketHashName,
        title: item.wear ? item.marketHashName.replace(WEAR_SUFFIX, "") : item.marketHashName,
        kind,
        caption: describeItemCaption(item.rarity, kind),
        rarity: item.rarity,
        tone: item.rarity && toRarityTone(item.rarity),
        imageUrl: item.imageUrl,
        wear: item.wear,
        stattrak: item.stattrak ?? false,
        souvenir: item.souvenir ?? false,
        added: wanted ? toAddedMark(wanted) : null,
    };
};
