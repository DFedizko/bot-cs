import type { Container } from "inversify";
import type { ByMykelCatalogHttp } from "@/contexts/catalog/infrastructure/http/bymykel/bymykel-catalog.http";
import { BYMYKEL_HTTP_CLIENT, BYMYKEL_CATALOG_HTTP } from "@/contexts/catalog/external/di/catalog.identifiers";
import { catalogContainer } from "../../di/__builders__/catalog-container.builder";
import { skinsNotGrouped } from "./__mocks__/skins-not-grouped.mock";
import { stickers } from "./__mocks__/stickers.mock";

const FILES_PATH = "/ByMykel/CSGO-API/main/public/api/en";

const FILE_BY_METHOD: [keyof ByMykelCatalogHttp, string][] = [
    ["getSkinsNotGrouped", "skins_not_grouped"],
    ["getStickers", "stickers"],
    ["getStickerSlabs", "sticker_slabs"],
    ["getGraffiti", "graffiti"],
    ["getHighlights", "highlights"],
    ["getCrates", "crates"],
    ["getMusicKits", "music_kits"],
    ["getPatches", "patches"],
    ["getCollectibles", "collectibles"],
    ["getKeychains", "keychains"],
    ["getAgents", "agents"],
    ["getKeys", "keys"],
];

let container: Container;

describe("ByMykelCatalogHttpAdapter", () => {
    beforeEach(() => {
        container = catalogContainer();
    });

    it.each(FILE_BY_METHOD)("Should read %s from the published %s file", async (method, file) => {
        const getSpy = jest.spyOn(container.get(BYMYKEL_HTTP_CLIENT), "get").mockResolvedValue([]);

        await container.get(BYMYKEL_CATALOG_HTTP)[method]();

        expect(getSpy).toHaveBeenCalledWith(`${FILES_PATH}/${file}.json`);
    });

    it("Should give the skins the client reads", async () => {
        jest.spyOn(container.get(BYMYKEL_HTTP_CLIENT), "get").mockResolvedValue(skinsNotGrouped());

        const skins = await container.get(BYMYKEL_CATALOG_HTTP).getSkinsNotGrouped();

        expect(skins).toEqual(skinsNotGrouped());
    });

    it("Should read a file served as plain text", async () => {
        jest.spyOn(container.get(BYMYKEL_HTTP_CLIENT), "get").mockResolvedValue(JSON.stringify(stickers()));

        const entries = await container.get(BYMYKEL_CATALOG_HTTP).getStickers();

        expect(entries).toEqual(stickers());
    });
});
