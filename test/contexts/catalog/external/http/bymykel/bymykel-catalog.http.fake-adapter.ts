// Source: https://github.com/ByMykel/CSGO-API (public/api/en/<file>.json), checked 2026-12-03.
import type { ByMykelCatalogHttp } from "@/contexts/catalog/infrastructure/http/bymykel/bymykel-catalog.http";
import type { GetAgents } from "@/contexts/catalog/infrastructure/http/bymykel/get-agents";
import type { GetCollectibles } from "@/contexts/catalog/infrastructure/http/bymykel/get-collectibles";
import type { GetCrates } from "@/contexts/catalog/infrastructure/http/bymykel/get-crates";
import type { GetGraffiti } from "@/contexts/catalog/infrastructure/http/bymykel/get-graffiti";
import type { GetHighlights } from "@/contexts/catalog/infrastructure/http/bymykel/get-highlights";
import type { GetKeychains } from "@/contexts/catalog/infrastructure/http/bymykel/get-keychains";
import type { GetKeys } from "@/contexts/catalog/infrastructure/http/bymykel/get-keys";
import type { GetMusicKits } from "@/contexts/catalog/infrastructure/http/bymykel/get-music-kits";
import type { GetPatches } from "@/contexts/catalog/infrastructure/http/bymykel/get-patches";
import type { GetSkinsNotGrouped } from "@/contexts/catalog/infrastructure/http/bymykel/get-skins-not-grouped";
import type { GetStickerSlabs } from "@/contexts/catalog/infrastructure/http/bymykel/get-sticker-slabs";
import type { GetStickers } from "@/contexts/catalog/infrastructure/http/bymykel/get-stickers";
import { NotFoundError } from "@/packages/infrastructure/http/errors/not-found.error";
import { agents } from "./__mocks__/agents.mock";
import { collectibles } from "./__mocks__/collectibles.mock";
import { crates } from "./__mocks__/crates.mock";
import { fileNotFound } from "./__mocks__/file-not-found.mock";
import { graffiti } from "./__mocks__/graffiti.mock";
import { highlights } from "./__mocks__/highlights.mock";
import { keychains } from "./__mocks__/keychains.mock";
import { keys } from "./__mocks__/keys.mock";
import { musicKits } from "./__mocks__/music-kits.mock";
import { patches } from "./__mocks__/patches.mock";
import { skinsNotGrouped } from "./__mocks__/skins-not-grouped.mock";
import { stickerSlabs } from "./__mocks__/sticker-slabs.mock";
import { stickers } from "./__mocks__/stickers.mock";

export type ByMykelFile = keyof ByMykelCatalogHttp;
export type ByMykelFiles = Record<ByMykelFile, readonly unknown[]>;

export class ByMykelCatalogHttpFakeAdapter implements ByMykelCatalogHttp {
    private readonly files: ByMykelFiles;

    constructor(
        files: Partial<ByMykelFiles> = {},
        private readonly unpublishedFiles: readonly ByMykelFile[] = [],
    ) {
        this.files = { ...ByMykelCatalogHttpFakeAdapter.publishedFiles(), ...files };
    }

    static unpublished(...files: ByMykelFile[]): ByMykelCatalogHttpFakeAdapter {
        const unpublished = files.length > 0 ? files : ByMykelCatalogHttpFakeAdapter.everyFile();
        return new ByMykelCatalogHttpFakeAdapter({}, unpublished);
    }

    static only(files: Partial<ByMykelFiles>): ByMykelCatalogHttpFakeAdapter {
        const empty = ByMykelCatalogHttpFakeAdapter.everyFile().map((file) => [file, []]);
        return new ByMykelCatalogHttpFakeAdapter({ ...Object.fromEntries(empty), ...files });
    }

    private static everyFile(): ByMykelFile[] {
        return Object.keys(ByMykelCatalogHttpFakeAdapter.publishedFiles()) as ByMykelFile[];
    }

    private static publishedFiles(): ByMykelFiles {
        return {
            getSkinsNotGrouped: skinsNotGrouped(),
            getStickers: stickers(),
            getStickerSlabs: stickerSlabs(),
            getGraffiti: graffiti(),
            getHighlights: highlights(),
            getCrates: crates(),
            getMusicKits: musicKits(),
            getPatches: patches(),
            getCollectibles: collectibles(),
            getKeychains: keychains(),
            getAgents: agents(),
            getKeys: keys(),
        };
    }

    getSkinsNotGrouped(): Promise<GetSkinsNotGrouped.Response> {
        return this.read("getSkinsNotGrouped");
    }

    getStickers(): Promise<GetStickers.Response> {
        return this.read("getStickers");
    }

    getStickerSlabs(): Promise<GetStickerSlabs.Response> {
        return this.read("getStickerSlabs");
    }

    getGraffiti(): Promise<GetGraffiti.Response> {
        return this.read("getGraffiti");
    }

    getHighlights(): Promise<GetHighlights.Response> {
        return this.read("getHighlights");
    }

    getCrates(): Promise<GetCrates.Response> {
        return this.read("getCrates");
    }

    getMusicKits(): Promise<GetMusicKits.Response> {
        return this.read("getMusicKits");
    }

    getPatches(): Promise<GetPatches.Response> {
        return this.read("getPatches");
    }

    getCollectibles(): Promise<GetCollectibles.Response> {
        return this.read("getCollectibles");
    }

    getKeychains(): Promise<GetKeychains.Response> {
        return this.read("getKeychains");
    }

    getAgents(): Promise<GetAgents.Response> {
        return this.read("getAgents");
    }

    getKeys(): Promise<GetKeys.Response> {
        return this.read("getKeys");
    }

    private async read<TResponse>(file: ByMykelFile): Promise<TResponse> {
        if (this.unpublishedFiles.includes(file)) throw new NotFoundError(fileNotFound);
        return structuredClone(this.files[file]) as TResponse;
    }
}
