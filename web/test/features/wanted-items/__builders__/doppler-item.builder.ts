import type { CatalogItem } from "@/features/wanted-items/model/catalog-item";
import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import type { Wear } from "@/shared/model/wear/wear";
import { catalogItemBuilder } from "./catalog-item.builder";

export const dopplerItemBuilder = (phase: DopplerPhase, wear: Wear): CatalogItem =>
    catalogItemBuilder({
        marketHashName: `★ Karambit | Doppler (${wear}) - ${phase}`,
        name: `★ Karambit | Doppler (${wear})`,
        weapon: "Karambit",
        skin: "Doppler",
        wear,
        phase,
    });
