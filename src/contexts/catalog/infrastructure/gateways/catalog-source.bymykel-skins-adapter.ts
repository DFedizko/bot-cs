import type { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { PhasedItemName } from "@/contexts/shared-kernel/domain/phased-item-name";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import type { Logger } from "@/packages/application/logger";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { CatalogRow } from "../sources/catalog.source";
import type { ByMykelCatalogHttp } from "../http/bymykel/bymykel-catalog.http";
import type { ByMykelRarityId } from "../http/bymykel/types/bymykel-skin";
import type { ByMykelSkinEntry } from "../http/bymykel/types/bymykel-skin-entry";
import { CatalogSourceByMykelFile } from "./catalog-source.bymykel-file";

export class CatalogSourceByMykelSkinsAdapter extends CatalogSourceByMykelFile<ByMykelSkinEntry> {
    private static readonly RARITY_BY_SOURCE_ID: Record<ByMykelRarityId, Rarity> = {
        rarity_common_weapon: Rarity.CONSUMER_GRADE,
        rarity_uncommon_weapon: Rarity.INDUSTRIAL_GRADE,
        rarity_rare_weapon: Rarity.MIL_SPEC_GRADE,
        rarity_mythical_weapon: Rarity.RESTRICTED,
        rarity_legendary_weapon: Rarity.CLASSIFIED,
        rarity_ancient_weapon: Rarity.COVERT,
        rarity_ancient: Rarity.EXTRAORDINARY,
        rarity_contraband_weapon: Rarity.CONTRABAND,
    };

    constructor(
        private readonly http: ByMykelCatalogHttp,
        validator: Validator<ByMykelSkinEntry>,
        logger: Logger,
    ) {
        super(ItemType.SKIN, validator, logger);
    }

    protected readEntries(): Promise<readonly unknown[]> {
        return this.http.getSkinsNotGrouped();
    }

    protected mapToRows(entry: ByMykelSkinEntry): CatalogRow[] {
        const plain = this.mapToPlainRow(entry);
        const { phase } = entry;
        if (!phase) return [plain];
        return [plain, { ...plain, phase, marketHashName: this.nameWithPhase(plain.marketHashName, phase) }];
    }

    private mapToPlainRow(entry: ByMykelSkinEntry): CatalogRow {
        return {
            type: ItemType.SKIN,
            marketHashName: entry.market_hash_name,
            name: this.reuseMarketNameIfSame(entry.name, entry.market_hash_name),
            rarity: CatalogSourceByMykelSkinsAdapter.RARITY_BY_SOURCE_ID[entry.rarity.id],
            imageUrl: entry.image,
            weapon: entry.weapon.name,
            skin: entry.pattern?.name ?? null,
            wear: entry.wear?.name ?? null,
            stattrak: entry.stattrak,
            souvenir: entry.souvenir ?? false,
            phase: null,
        };
    }

    private nameWithPhase(marketHashName: string, phase: DopplerPhase): string {
        return PhasedItemName.of(marketHashName, phase).getMarketHashName();
    }
}
