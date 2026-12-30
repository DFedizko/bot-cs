import type { SteamAssetProperty } from "./steam-asset-property";

export interface SteamReceivedProperties {
    readReceivedProperties(offerId: string): Promise<readonly SteamAssetProperty[]>;
}
