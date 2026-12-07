import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { ByMykelCatalogHttp } from "../../../infrastructure/http/bymykel/bymykel-catalog.http";
import type { GetAgents } from "../../../infrastructure/http/bymykel/get-agents";
import type { GetCollectibles } from "../../../infrastructure/http/bymykel/get-collectibles";
import type { GetCrates } from "../../../infrastructure/http/bymykel/get-crates";
import type { GetGraffiti } from "../../../infrastructure/http/bymykel/get-graffiti";
import type { GetHighlights } from "../../../infrastructure/http/bymykel/get-highlights";
import type { GetKeychains } from "../../../infrastructure/http/bymykel/get-keychains";
import type { GetKeys } from "../../../infrastructure/http/bymykel/get-keys";
import type { GetMusicKits } from "../../../infrastructure/http/bymykel/get-music-kits";
import type { GetPatches } from "../../../infrastructure/http/bymykel/get-patches";
import type { GetSkinsNotGrouped } from "../../../infrastructure/http/bymykel/get-skins-not-grouped";
import type { GetStickerSlabs } from "../../../infrastructure/http/bymykel/get-sticker-slabs";
import type { GetStickers } from "../../../infrastructure/http/bymykel/get-stickers";

export class ByMykelCatalogHttpAdapter implements ByMykelCatalogHttp {
    static readonly BASE_URL = "https://raw.githubusercontent.com";
    static readonly FILES_PATH = "/ByMykel/CSGO-API/main/public/api/en";
    private static readonly FILE = {
        SKINS: "skins_not_grouped",
        STICKERS: "stickers",
        STICKER_SLABS: "sticker_slabs",
        GRAFFITI: "graffiti",
        HIGHLIGHTS: "highlights",
        CRATES: "crates",
        MUSIC_KITS: "music_kits",
        PATCHES: "patches",
        COLLECTIBLES: "collectibles",
        KEYCHAINS: "keychains",
        AGENTS: "agents",
        KEYS: "keys",
    } as const;

    constructor(private readonly client: HttpClient) {}

    getSkinsNotGrouped(): Promise<GetSkinsNotGrouped.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.SKINS);
    }

    getStickers(): Promise<GetStickers.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.STICKERS);
    }

    getStickerSlabs(): Promise<GetStickerSlabs.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.STICKER_SLABS);
    }

    getGraffiti(): Promise<GetGraffiti.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.GRAFFITI);
    }

    getHighlights(): Promise<GetHighlights.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.HIGHLIGHTS);
    }

    getCrates(): Promise<GetCrates.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.CRATES);
    }

    getMusicKits(): Promise<GetMusicKits.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.MUSIC_KITS);
    }

    getPatches(): Promise<GetPatches.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.PATCHES);
    }

    getCollectibles(): Promise<GetCollectibles.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.COLLECTIBLES);
    }

    getKeychains(): Promise<GetKeychains.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.KEYCHAINS);
    }

    getAgents(): Promise<GetAgents.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.AGENTS);
    }

    getKeys(): Promise<GetKeys.Response> {
        return this.getFile(ByMykelCatalogHttpAdapter.FILE.KEYS);
    }

    private async getFile<TResponse>(file: string): Promise<TResponse> {
        const path = `${ByMykelCatalogHttpAdapter.FILES_PATH}/${file}.json`;
        const body = await this.client.get<TResponse | string>(path);
        return typeof body === "string" ? JSON.parse(body) : body;
    }
}
