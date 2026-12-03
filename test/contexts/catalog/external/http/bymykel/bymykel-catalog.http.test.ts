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
import { ByMykelCatalogHttpFakeAdapter, type ByMykelFile } from "./bymykel-catalog.http.fake-adapter";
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

const EVERY_FILE: [ByMykelFile, () => readonly unknown[]][] = [
    ["getSkinsNotGrouped", skinsNotGrouped],
    ["getStickers", stickers],
    ["getStickerSlabs", stickerSlabs],
    ["getGraffiti", graffiti],
    ["getHighlights", highlights],
    ["getCrates", crates],
    ["getMusicKits", musicKits],
    ["getPatches", patches],
    ["getCollectibles", collectibles],
    ["getKeychains", keychains],
    ["getAgents", agents],
    ["getKeys", keys],
];

describe("ByMykelCatalogHttp", () => {
    it.each(EVERY_FILE)("Should give every entry of %s, tradable or not", async (file, entries) => {
        const response: readonly unknown[] = await new ByMykelCatalogHttpFakeAdapter()[file]();

        expect(response).toEqual(entries());
    });

    it("Should type every file by its contract", async () => {
        const http = new ByMykelCatalogHttpFakeAdapter();

        const files = await Promise.all([
            http.getSkinsNotGrouped(),
            http.getStickers(),
            http.getStickerSlabs(),
            http.getGraffiti(),
            http.getHighlights(),
            http.getCrates(),
            http.getMusicKits(),
            http.getPatches(),
            http.getCollectibles(),
            http.getKeychains(),
            http.getAgents(),
            http.getKeys(),
        ]);

        expectTypeOf(files).toEqualTypeOf<
            [
                GetSkinsNotGrouped.Response,
                GetStickers.Response,
                GetStickerSlabs.Response,
                GetGraffiti.Response,
                GetHighlights.Response,
                GetCrates.Response,
                GetMusicKits.Response,
                GetPatches.Response,
                GetCollectibles.Response,
                GetKeychains.Response,
                GetAgents.Response,
                GetKeys.Response,
            ]
        >();
    });

    it("Should give new objects on every call", async () => {
        const http = new ByMykelCatalogHttpFakeAdapter();
        const [first] = await http.getStickers();
        Object.assign(first ?? {}, { market_hash_name: "changed" });

        const response = await http.getStickers();

        expect(response).toEqual(stickers());
    });

    it.each(EVERY_FILE)("Should fail as not found when %s is not published", async (file) => {
        const request = ByMykelCatalogHttpFakeAdapter.unpublished(file)[file]();

        await expect(request).rejects.toThrow(new NotFoundError(fileNotFound));
    });

    it("Should still give the files that are published when another is not", async () => {
        const response = await ByMykelCatalogHttpFakeAdapter.unpublished("getStickers").getCrates();

        expect(response).toEqual(crates());
    });
});
