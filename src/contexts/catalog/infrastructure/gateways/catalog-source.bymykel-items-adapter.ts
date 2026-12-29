import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { AgentRarity } from "@/contexts/shared-kernel/domain/agent-rarity";
import type { ItemRarity } from "@/contexts/shared-kernel/domain/item-rarity";
import { CS2StickerRarity } from "@/contexts/shared-kernel/domain/sticker-rarity";
import type { Logger } from "@/packages/application/logger";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { CatalogRow } from "../sources/catalog.source";
import type { ByMykelCatalogHttp } from "../http/bymykel/bymykel-catalog.http";
import type { ByMykelItemEntry, ByMykelTradableRarityId } from "../http/bymykel/types/bymykel-item-entry";
import { CatalogSourceByMykelFile } from "./catalog-source.bymykel-file";

export type ByMykelItemType = Exclude<ItemType, ItemType.SKIN>;

type FileReader = (http: ByMykelCatalogHttp) => Promise<readonly unknown[]>;

export class CatalogSourceByMykelItemsAdapter extends CatalogSourceByMykelFile<ByMykelItemEntry> {
    private static readonly READER_BY_TYPE: Record<ByMykelItemType, FileReader> = {
        [ItemType.STICKER]: (http) => http.getStickers(),
        [ItemType.STICKER_SLAB]: (http) => http.getStickerSlabs(),
        [ItemType.GRAFFITI]: (http) => http.getGraffiti(),
        [ItemType.SOUVENIR_CHARM]: (http) => http.getHighlights(),
        [ItemType.CASE]: (http) => http.getCrates(),
        [ItemType.MUSIC_KIT]: (http) => http.getMusicKits(),
        [ItemType.PATCH]: (http) => http.getPatches(),
        [ItemType.COLLECTIBLE]: (http) => http.getCollectibles(),
        [ItemType.CHARM]: (http) => http.getKeychains(),
        [ItemType.AGENT]: (http) => http.getAgents(),
        [ItemType.KEY]: (http) => http.getKeys(),
    };

    static readonly TYPES = Object.keys(CatalogSourceByMykelItemsAdapter.READER_BY_TYPE) as ByMykelItemType[];

    private static readonly RARITY_BY_SOURCE_ID: Record<ByMykelTradableRarityId, ItemRarity> = {
        rarity_common: CS2StickerRarity.BASE_GRADE,
        rarity_common_highlight: CS2StickerRarity.BASE_GRADE,
        rarity_rare: CS2StickerRarity.HIGH_GRADE,
        rarity_mythical: CS2StickerRarity.REMARKABLE,
        rarity_legendary: CS2StickerRarity.EXOTIC,
        rarity_ancient: CS2StickerRarity.EXTRAORDINARY,
        rarity_contraband: CS2StickerRarity.CONTRABAND,
        rarity_rare_character: AgentRarity.DISTINGUISHED,
        rarity_mythical_character: AgentRarity.EXCEPTIONAL,
        rarity_legendary_character: AgentRarity.SUPERIOR,
        rarity_ancient_character: AgentRarity.MASTER,
    };

    constructor(
        private readonly itemType: ByMykelItemType,
        private readonly http: ByMykelCatalogHttp,
        validator: Validator<ByMykelItemEntry>,
        logger: Logger,
    ) {
        super(itemType, validator, logger);
    }

    protected readEntries(): Promise<readonly unknown[]> {
        return CatalogSourceByMykelItemsAdapter.READER_BY_TYPE[this.itemType](this.http);
    }

    protected mapToRows(entry: ByMykelItemEntry): CatalogRow[] {
        return [
            {
                type: this.itemType,
                marketHashName: entry.market_hash_name,
                name: this.reuseMarketNameIfSame(entry.name, entry.market_hash_name),
                rarity: entry.rarity ? CatalogSourceByMykelItemsAdapter.RARITY_BY_SOURCE_ID[entry.rarity.id] : null,
                imageUrl: entry.image,
                weapon: null,
                skin: null,
                wear: null,
                stattrak: null,
                souvenir: null,
                phase: null,
            },
        ];
    }
}
