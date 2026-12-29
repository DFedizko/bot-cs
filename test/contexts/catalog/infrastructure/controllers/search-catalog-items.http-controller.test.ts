import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER, QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE, MAX_PAGE_SIZE } from "@/packages/building-blocks/pagination";
import { SearchCatalogItemsQuery } from "@/contexts/catalog/application/search-catalog-items/search-catalog-items.query";
import { awpAsiimovFieldTested } from "../../external/http/bymykel/__mocks__/bymykel-skin.mock";
import { loadCatalog, startCatalogApi } from "./__builders__/catalog-api.builder";

const PAGE = 2;
const PAGE_SIZE = 5;
const ASIIMOV = {
    type: ItemType.SKIN,
    marketHashName: "AWP | Asiimov (Field-Tested)",
    name: "AWP | Asiimov (Field-Tested)",
    rarity: Rarity.COVERT,
    imageUrl: awpAsiimovFieldTested.image,
    weapon: "AWP",
    skin: "Asiimov",
    wear: WearName.FIELD_TESTED,
    stattrak: false,
    souvenir: false,
    phase: null,
};
const STATTRAK_NAME = "StatTrak™ AWP | Asiimov (Field-Tested)";
const STATTRAK_ASIIMOV = { ...ASIIMOV, marketHashName: STATTRAK_NAME, name: STATTRAK_NAME, stattrak: true };

let container: Container;

describe("SearchCatalogItemsHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer the catalog items that match the text", async () => {
        const api = await startCatalogApi(container);
        await loadCatalog(container);

        const response = await api.search("q=awp%20asii");

        expect(response).toEqual({
            status: HttpStatus.OK,
            body: { items: [ASIIMOV, STATTRAK_ASIIMOV], page: FIRST_PAGE, pageSize: DEFAULT_PAGE_SIZE, total: 2 },
        });
    });

    it("Should answer the asked page of the matching items", async () => {
        const api = await startCatalogApi(container);
        await loadCatalog(container);

        const response = await api.search("q=awp%20asii&page=2&pageSize=1");

        expect(response.body).toEqual({ items: [STATTRAK_ASIIMOV], page: 2, pageSize: 1, total: 2 });
    });

    it("Should ask the query bus with the trimmed text and the page", async () => {
        const askSpy = jest.spyOn(container.get(QUERY_BUS), "ask");
        const api = await startCatalogApi(container);

        await api.search(`q=%20awp%20asii%20&page=${PAGE}&pageSize=${PAGE_SIZE}`);

        expect(askSpy).toHaveBeenCalledWith(
            new SearchCatalogItemsQuery({ text: "awp asii", page: PAGE, pageSize: PAGE_SIZE }),
        );
    });

    it("Should answer service unavailable while the catalog is not loaded", async () => {
        const api = await startCatalogApi(container);

        const response = await api.search("q=awp%20asii");

        expect(response).toEqual({
            status: HttpStatus.SERVICE_UNAVAILABLE,
            body: { code: "CATALOG_UNAVAILABLE", message: "The catalog is not loaded yet; try again in a moment" },
        });
    });

    it.each([
        ["no text", "", "q"],
        ["a text of one character", "q=a", "q"],
        ["a text of one character between spaces", "q=%20%20a%20%20", "q"],
        ["a page below the first", "q=awp&page=0", "page"],
        ["a page that is not a whole number", "q=awp&page=many", "page"],
        ["a page size below one", "q=awp&pageSize=0", "pageSize"],
        ["a page size above the max", `q=awp&pageSize=${MAX_PAGE_SIZE + 1}`, "pageSize"],
    ])("Should answer bad request naming the field for %s", async (_case, query, field) => {
        const api = await startCatalogApi(container);
        await loadCatalog(container);

        const response = await api.search(query);

        expect(response).toMatchObject({
            status: HttpStatus.BAD_REQUEST,
            body: { code: "VALIDATION_ERROR", fields: [{ path: field }] },
        });
    });
});
