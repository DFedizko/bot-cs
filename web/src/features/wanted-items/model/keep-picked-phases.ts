import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import type { CatalogItem } from "./catalog-item";

export const keepPickedPhases = (
    item: CatalogItem,
    versions: ReadonlyArray<CatalogItem>,
    picked: ReadonlyArray<DopplerPhase>,
): Array<CatalogItem> => {
    const phases: ReadonlyArray<DopplerPhase | null> = picked.length > 0 ? picked : [item.phase];
    return versions.filter(({ phase }) => phases.includes(phase));
};
