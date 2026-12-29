import { logged } from "@/__builders__/logged.builder";
import { CATALOG_LOG_EVENTS } from "@/contexts/catalog/infrastructure/catalog.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { NotFoundError } from "@/packages/infrastructure/http/errors/not-found.error";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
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
const DOPPLER = karambitDopplerBlackPearl.market_hash_name;
const TRADABLE_IN_EVERY_FILE = 16;
const PHASED_SKINS = 1;
const SKIN_NAMES = skinsNotGrouped().length + PHASED_SKINS;

const sourceServes = (container: Container, http: ByMykelCatalogHttpFakeAdapter) =>
    container.rebind(BYMYKEL_CATALOG_HTTP).toConstantValue(http);

let container: Container;

describe("CatalogSourceByMykelAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should give the tradable items of every file", async () => {
        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows).toHaveLength(SKIN_NAMES + TRADABLE_IN_EVERY_FILE);
    });

    it("Should give every item type", async () => {
        const rows = await container.get(CATALOG_SOURCE).load();

        expect(new Set(rows.map(({ type }) => type))).toEqual(new Set(Object.values(ItemType)));
    });

    it("Should give each phase of a Doppler its own name and picture, after the plain name", async () => {
        sourceServes(
            container,
            ByMykelCatalogHttpFakeAdapter.only({ getSkinsNotGrouped: [DOPPLER_PHASE_ONE, DOPPLER_PHASE_TWO] }),
        );

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows.map(({ marketHashName, phase, imageUrl }) => ({ marketHashName, phase, imageUrl }))).toEqual([
            { marketHashName: DOPPLER, phase: null, imageUrl: DOPPLER_PHASE_ONE.image },
            { marketHashName: `${DOPPLER} - Phase 1`, phase: DopplerPhase.PHASE_1, imageUrl: DOPPLER_PHASE_ONE.image },
            { marketHashName: `${DOPPLER} - Phase 2`, phase: DopplerPhase.PHASE_2, imageUrl: DOPPLER_PHASE_TWO.image },
        ]);
    });

    it("Should keep only the first item of a market name listed more than once", async () => {
        const again = { ...kilowattCase, image: "https://example.com/again.png" };
        sourceServes(container, ByMykelCatalogHttpFakeAdapter.only({ getCrates: [kilowattCase, again] }));

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows.map(({ imageUrl }) => imageUrl)).toEqual([kilowattCase.image]);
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

        await container.get(CATALOG_SOURCE).load();

        expect(logged(container).entriesOf(CATALOG_LOG_EVENTS.FILE_FAILED)).toEqual([
            expect.objectContaining({
                level: "warn",
                fields: { itemType: "Sticker" },
                error: expect.objectContaining({ message: fileNotFound }),
            }),
        ]);
    });

    it("Should fail as the source fails when every file fails", async () => {
        sourceServes(container, ByMykelCatalogHttpFakeAdapter.unpublished());

        const loading = container.get(CATALOG_SOURCE).load();

        await expect(loading).rejects.toThrow(NotFoundError);
    });
});
