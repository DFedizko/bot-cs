import { lacksDopplerPhase } from "@/shared/model/doppler-phase/lacks-doppler-phase";
import { readDopplerPhase } from "@/shared/model/doppler-phase/read-doppler-phase";
import { toRarityTone } from "@/shared/model/rarity/to-rarity-tone";
import { describeItemCaption } from "./describe-item-caption";
import { describeMax } from "./describe-max";
import { toItemKind } from "./to-item-kind";
import type { WantedItem, WantedItemCatalog } from "./wanted-item";
import type { WantedItemView } from "./wanted-item-view";

const UNKNOWN_ITEM = {
    kind: null,
    caption: null,
    rarityName: null,
    tone: null,
    imageUrl: null,
    wear: null,
    stattrak: false,
    souvenir: false,
};

const toNames = (name: string, kind: string, { skin }: WantedItemCatalog) =>
    skin ? { title: skin, shortName: `${kind} | ${skin}` } : { title: name, shortName: name };

export function toWantedItemView({ name, maxFor, enabled, catalog }: WantedItem): WantedItemView {
    const shared = {
        name,
        enabled,
        max: describeMax(maxFor),
        phase: readDopplerPhase(name),
        lacksPhase: lacksDopplerPhase(name),
    };
    if (!catalog) return { ...shared, ...UNKNOWN_ITEM, title: name, shortName: name };
    const kind = toItemKind({ name, type: catalog.type, weapon: catalog.weapon });
    return {
        ...shared,
        ...toNames(name, kind, catalog),
        kind,
        caption: describeItemCaption(catalog.rarity, kind),
        rarityName: catalog.rarity,
        tone: catalog.rarity && toRarityTone(catalog.rarity),
        imageUrl: catalog.imageUrl,
        wear: catalog.wear,
        stattrak: catalog.stattrak ?? false,
        souvenir: catalog.souvenir ?? false,
    };
}
