import type { SteamEconItem } from "./steam-trade-offer";

export interface SteamInventory {
    getTradableItems(appId: number, contextId: string): Promise<SteamEconItem[]>;
}
