import { RARITY_ORDER } from "@/contexts/shared-kernel/domain/rarity-order";
import { DESCENDING, type SortOrder } from "@/packages/building-blocks/sort";
import type { Comparator } from "@/packages/infrastructure/in-memory-query/comparators/comparator";
import { RankComparator } from "@/packages/infrastructure/in-memory-query/comparators/rank.comparator";
import { ReversedComparator } from "@/packages/infrastructure/in-memory-query/comparators/reversed.comparator";
import type { WantedItemEntry } from "./wanted-item-list.row";

export class WantedItemEntriesRaritySorter {
    private static readonly NO_RARITY_RANK = -1;
    private static readonly BY_RARITY: Comparator<WantedItemEntry> = new RankComparator(
        ({ catalog }) => catalog?.rarity,
        RARITY_ORDER,
        WantedItemEntriesRaritySorter.NO_RARITY_RANK,
    );
    private static readonly REVERSED = new ReversedComparator(WantedItemEntriesRaritySorter.BY_RARITY);

    static sort(entries: readonly WantedItemEntry[], order: SortOrder): WantedItemEntry[] {
        const comparator =
            order === DESCENDING ? WantedItemEntriesRaritySorter.REVERSED : WantedItemEntriesRaritySorter.BY_RARITY;
        return entries.toSorted((first, second) => comparator.compare(first, second));
    }
}
