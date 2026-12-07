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
    private static readonly NO_WEARS: readonly CatalogRow[] = [];
    private readonly wearsByVariant: ReadonlyMap<string, readonly CatalogRow[]>;

    constructor(rows: readonly CatalogRow[]) {
        this.wearsByVariant = this.groupByVariant(rows.filter((row) => row.wear !== null));
    }

    wearsOf(item: CatalogRow): readonly CatalogRow[] {
        const wears = item.wear === null ? undefined : this.wearsByVariant.get(this.variantOf(item));
        return wears?.includes(item) ? wears : CatalogWearsIndex.NO_WEARS;
    }

    private groupByVariant(worn: readonly CatalogRow[]): ReadonlyMap<string, readonly CatalogRow[]> {
        const sorted = worn.toSorted((first, second) => CatalogWearsIndex.BEST_WEAR_FIRST.compare(first, second));
        return Map.groupBy(sorted, (row) => this.variantOf(row));
    }

    private variantOf({ weapon, skin, stattrak, souvenir }: CatalogRow): string {
        return JSON.stringify([weapon, skin, stattrak, souvenir]);
    }
}
