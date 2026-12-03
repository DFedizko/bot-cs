import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { NotFoundError } from "@/packages/infrastructure/http/errors/not-found.error";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { BYMYKEL_CATALOG_HTTP, CATALOG_SOURCE } from "@/contexts/catalog/external/di/catalog.identifiers";
import { ByMykelCatalogHttpFakeAdapter } from "../../external/http/bymykel/bymykel-catalog.http.fake-adapter";
import { fileNotFound } from "../../external/http/bymykel/__mocks__/file-not-found.mock";
import {
    karambitDopplerBlackPearl,
    skinsNotGrouped,
} from "../../external/http/bymykel/__mocks__/skins-not-grouped.mock";
import { stickerCrownFoil } from "../../external/http/bymykel/__mocks__/stickers.mock";
import { kilowattCase } from "../../external/http/bymykel/__mocks__/crates.mock";

const DOPPLER_PHASE_ONE = { ...karambitDopplerBlackPearl, phase: "Phase 1", image: "https://example.com/phase-1.png" };
const DOPPLER_PHASE_TWO = { ...karambitDopplerBlackPearl, phase: "Phase 2", image: "https://example.com/phase-2.png" };
const TRADABLE_IN_EVERY_FILE = 16;

const sourceServes = (container: Container, http: ByMykelCatalogHttpFakeAdapter) =>
    container.rebind(BYMYKEL_CATALOG_HTTP).toConstantValue(http);

let container: Container;

describe("CatalogSourceByMykelAdapter", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    it("Should give the tradable items of every file", async () => {
        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows).toHaveLength(skinsNotGrouped().length + TRADABLE_IN_EVERY_FILE);
    });

    it("Should give every item type", async () => {
        const rows = await container.get(CATALOG_SOURCE).load();

        expect(new Set(rows.map(({ type }) => type))).toEqual(new Set(Object.values(ItemType)));
    });

    it("Should keep only the first item of a market name listed more than once", async () => {
        sourceServes(
            container,
            ByMykelCatalogHttpFakeAdapter.only({ getSkinsNotGrouped: [DOPPLER_PHASE_ONE, DOPPLER_PHASE_TWO] }),
        );

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows.map(({ imageUrl }) => imageUrl)).toEqual([DOPPLER_PHASE_ONE.image]);
    });

    it("Should still give the other files when one fails", async () => {
        const http = new ByMykelCatalogHttpFakeAdapter({ getStickers: [stickerCrownFoil], getCrates: [kilowattCase] }, [
            "getSkinsNotGrouped",
        ]);
        sourceServes(container, http);

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows.map(({ marketHashName }) => marketHashName)).toContain(kilowattCase.market_hash_name);
    });

    it("Should log the file that fails", async () => {
        sourceServes(container, ByMykelCatalogHttpFakeAdapter.unpublished("getStickers"));
        const logSpy = jest.spyOn(container.get(LOGGER), "log");

        await container.get(CATALOG_SOURCE).load();

        expect(logSpy.mock.calls).toEqual([[`Could not load the Sticker items of the catalog: ${fileNotFound}`]]);
    });

    it("Should fail as the source fails when every file fails", async () => {
        sourceServes(container, ByMykelCatalogHttpFakeAdapter.unpublished());

        const loading = container.get(CATALOG_SOURCE).load();

        await expect(loading).rejects.toThrow(NotFoundError);
    });
});
