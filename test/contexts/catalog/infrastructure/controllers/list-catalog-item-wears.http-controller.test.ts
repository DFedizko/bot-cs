import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER, QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { ListCatalogItemWearsQuery } from "@/contexts/catalog/application/list-catalog-item-wears/list-catalog-item-wears.query";
import { CATALOG_SOURCE } from "@/contexts/catalog/external/di/catalog.identifiers";
import { catalogRow, dopplerRow, plainDopplerRow } from "../../__builders__/catalog-row.builder";
import { loadCatalog, startCatalogApi } from "./__builders__/catalog-api.builder";

const FIELD_TESTED = catalogRow();
const WELL_WORN = catalogRow({ marketHashName: "AWP | Asiimov (Well-Worn)", wear: WearName.WELL_WORN });
const STATTRAK = catalogRow({ marketHashName: "StatTrak™ AWP | Asiimov (Field-Tested)", stattrak: true });
const ASIIMOV_QUERY = `marketHashName=${encodeURIComponent(WELL_WORN.marketHashName)}`;

const startWithCatalog = async (container: Container) => {
    jest.spyOn(container.get(CATALOG_SOURCE), "load").mockResolvedValue([WELL_WORN, STATTRAK, FIELD_TESTED]);
    const api = await startCatalogApi(container);
    await loadCatalog(container);
    return api;
};

let container: Container;

describe("ListCatalogItemWearsHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer the wears of the item's skin and version, from the best to the worst", async () => {
        const api = await startWithCatalog(container);

        const response = await api.wearsOf(ASIIMOV_QUERY);

        expect(response).toEqual({ status: HttpStatus.OK, body: { items: [FIELD_TESTED, WELL_WORN], phases: [] } });
    });

    it("Should answer only the wears a StatTrak™ knife exists in", async () => {
        const fade = { weapon: "Karambit", skin: "Fade", stattrak: true };
        const fadeFn = catalogRow({
            ...fade,
            marketHashName: "★ StatTrak™ Karambit | Fade (Factory New)",
            wear: WearName.FACTORY_NEW,
        });
        const normalMw = catalogRow({
            ...fade,
            marketHashName: "★ Karambit | Fade (Minimal Wear)",
            wear: WearName.MINIMAL_WEAR,
            stattrak: false,
        });
        jest.spyOn(container.get(CATALOG_SOURCE), "load").mockResolvedValue([normalMw, fadeFn]);
        const api = await startCatalogApi(container);
        await loadCatalog(container);

        const response = await api.wearsOf(`marketHashName=${encodeURIComponent(fadeFn.marketHashName)}`);

        expect(response).toEqual({ status: HttpStatus.OK, body: { items: [fadeFn], phases: [] } });
    });

    it("Should answer a phase's own wears and every phase of the knife", async () => {
        const ruby = dopplerRow(DopplerPhase.RUBY);
        const phaseOne = dopplerRow(DopplerPhase.PHASE_1);
        jest.spyOn(container.get(CATALOG_SOURCE), "load").mockResolvedValue([plainDopplerRow(), ruby, phaseOne]);
        const api = await startCatalogApi(container);
        await loadCatalog(container);

        const response = await api.wearsOf(`marketHashName=${encodeURIComponent(ruby.marketHashName)}`);

        expect(response).toEqual({ status: HttpStatus.OK, body: { items: [ruby], phases: [phaseOne, ruby] } });
    });

    it("Should answer no wear for a market name the catalog doesn't know", async () => {
        const api = await startWithCatalog(container);

        const response = await api.wearsOf("marketHashName=Not%20A%20Real%20Item");

        expect(response).toEqual({ status: HttpStatus.OK, body: { items: [], phases: [] } });
    });

    it("Should ask the query bus with the trimmed market name", async () => {
        const askSpy = jest.spyOn(container.get(QUERY_BUS), "ask");
        const api = await startCatalogApi(container);

        await api.wearsOf(`marketHashName=%20${encodeURIComponent(WELL_WORN.marketHashName)}%20`);

        expect(askSpy).toHaveBeenCalledWith(
            new ListCatalogItemWearsQuery({ marketHashName: WELL_WORN.marketHashName }),
        );
    });

    it("Should answer service unavailable while the catalog is not loaded", async () => {
        const api = await startCatalogApi(container);

        const response = await api.wearsOf(ASIIMOV_QUERY);

        expect(response).toEqual({
            status: HttpStatus.SERVICE_UNAVAILABLE,
            body: { code: "CATALOG_UNAVAILABLE", message: "The catalog is not loaded yet; try again in a moment" },
        });
    });

    it.each([
        ["no market name", ""],
        ["a blank market name", "marketHashName=%20%20"],
        ["a market name above the max length", `marketHashName=${"a".repeat(MarketHashName.MAX_LENGTH + 1)}`],
    ])("Should answer bad request naming the market name for %s", async (_case, query) => {
        const api = await startWithCatalog(container);

        const response = await api.wearsOf(query);

        expect(response).toMatchObject({
            status: HttpStatus.BAD_REQUEST,
            body: { code: "VALIDATION_ERROR", fields: [{ path: "marketHashName" }] },
        });
    });
});
