import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import type { CatalogItem } from "./catalog-item";

export const toOwnPhases = ({ phase }: CatalogItem): Array<DopplerPhase> => (phase ? [phase] : []);
