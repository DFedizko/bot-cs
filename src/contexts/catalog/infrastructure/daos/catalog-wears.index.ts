import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { RankComparator } from "@/packages/infrastructure/in-memory-query/comparators/rank.comparator";
import type { CatalogRow } from "../sources/catalog.source";

export class CatalogWearsIndex {
    private static readonly WEAR_ORDER: readonly WearName[] = [
        WearName.FACTORY_NEW,
        WearName.MINIMAL_WEAR,
        WearName.FIELD_TESTED,
        WearName.WELL_WORN,
        WearName.BATTLE_SCARRED,
    ];
    private static readonly BEST_WEAR_FIRST = new RankComparator<CatalogRow, WearName>(
        ({ wear }) => wear,
        CatalogWearsIndex.WEAR_ORDER,
        CatalogWearsIndex.WEAR_ORDER.length,
    );
    private static readonly PHASE_ORDER = Object.values(DopplerPhase);
    private static readonly FIRST_PHASE_FIRST = new RankComparator<CatalogRow, DopplerPhase>(
        ({ phase }) => phase,
        CatalogWearsIndex.PHASE_ORDER,
        CatalogWearsIndex.PHASE_ORDER.length,
    );
    private static readonly NONE: readonly CatalogRow[] = [];
    private readonly wearsByVariant: ReadonlyMap<string, readonly CatalogRow[]>;
    private readonly phasesBySkin: ReadonlyMap<string, readonly CatalogRow[]>;

    constructor(rows: readonly CatalogRow[]) {
        const worn = rows.filter((row) => row.wear !== null);
        const bestWearFirst = worn.toSorted((first, second) =>
            CatalogWearsIndex.BEST_WEAR_FIRST.compare(first, second),
        );
        this.wearsByVariant = Map.groupBy(bestWearFirst, (row) => this.variantOf(row));
        this.phasesBySkin = this.groupPhases(bestWearFirst.filter((row) => row.phase !== null));
    }

    wearsOf(item: CatalogRow): readonly CatalogRow[] {
        const wears = item.wear === null ? undefined : this.wearsByVariant.get(this.variantOf(item));
        return wears?.includes(item) ? wears : CatalogWearsIndex.NONE;
    }

    phasesOf(item: CatalogRow): readonly CatalogRow[] {
        return this.phasesBySkin.get(this.skinOf(item)) ?? CatalogWearsIndex.NONE;
    }

    private groupPhases(phased: readonly CatalogRow[]): ReadonlyMap<string, readonly CatalogRow[]> {
        const sorted = phased.toSorted((first, second) => CatalogWearsIndex.FIRST_PHASE_FIRST.compare(first, second));
        return Map.groupBy(sorted, (row) => this.skinOf(row));
    }

    private variantOf(row: CatalogRow): string {
        return JSON.stringify([this.skinOf(row), row.phase]);
    }

    private skinOf({ weapon, skin, stattrak, souvenir }: CatalogRow): string {
        return JSON.stringify([weapon, skin, stattrak, souvenir]);
    }
}
