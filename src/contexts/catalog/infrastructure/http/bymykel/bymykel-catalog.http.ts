import type { GetAgents } from "./get-agents";
import type { GetCollectibles } from "./get-collectibles";
import type { GetCrates } from "./get-crates";
import type { GetGraffiti } from "./get-graffiti";
import type { GetHighlights } from "./get-highlights";
import type { GetKeychains } from "./get-keychains";
import type { GetKeys } from "./get-keys";
import type { GetMusicKits } from "./get-music-kits";
import type { GetPatches } from "./get-patches";
import type { GetSkinsNotGrouped } from "./get-skins-not-grouped";
import type { GetStickerSlabs } from "./get-sticker-slabs";
import type { GetStickers } from "./get-stickers";

export interface ByMykelCatalogHttp {
    getSkinsNotGrouped(): Promise<GetSkinsNotGrouped.Response>;
    getStickers(): Promise<GetStickers.Response>;
    getStickerSlabs(): Promise<GetStickerSlabs.Response>;
    getGraffiti(): Promise<GetGraffiti.Response>;
    getHighlights(): Promise<GetHighlights.Response>;
    getCrates(): Promise<GetCrates.Response>;
    getMusicKits(): Promise<GetMusicKits.Response>;
    getPatches(): Promise<GetPatches.Response>;
    getCollectibles(): Promise<GetCollectibles.Response>;
    getKeychains(): Promise<GetKeychains.Response>;
    getAgents(): Promise<GetAgents.Response>;
    getKeys(): Promise<GetKeys.Response>;
}
