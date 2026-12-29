import type { DopplerPhase } from "./doppler-phase";
import { DOPPLER_PHASES } from "./doppler-phases";

const PHASED_NAME = /\| (?:Gamma )?Doppler \([^)]+\) - (?<phase>.+)$/;

export const readDopplerPhase = (marketName: string): DopplerPhase | null => {
    const named = PHASED_NAME.exec(marketName)?.groups?.phase;
    return DOPPLER_PHASES.find((phase) => phase === named) ?? null;
};
