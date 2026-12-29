import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import { DOPPLER_PHASES } from "@/shared/model/doppler-phase/doppler-phases";
import type { CatalogItem } from "./catalog-item";
import type { PhaseChoice } from "./phase-choice";

export const toPhaseChoices = (
    versions: ReadonlyArray<CatalogItem>,
    picked: ReadonlyArray<DopplerPhase>,
): Array<PhaseChoice> =>
    DOPPLER_PHASES.filter((phase) => versions.some((item) => item.phase === phase)).map((phase) => ({
        phase,
        picked: picked.includes(phase),
    }));
