import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE } from "@/packages/building-blocks/pagination";
import { SearchCatalogItemsQuery } from "@/contexts/catalog/application/search-catalog-items/search-catalog-items.query";
import { CATALOG_ITEMS_DAO, SEARCH_CATALOG_ITEMS_HANDLER } from "@/contexts/catalog/external/di/catalog.identifiers";
import { catalogRow } from "../../__builders__/catalog-row.builder";

const TEXT = "awp asii";
const PAGE = 3;
const PAGE_SIZE = 5;
const ASIIMOV_FOUND = { items: [catalogRow()], page: FIRST_PAGE, pageSize: DEFAULT_PAGE_SIZE, total: 1 };

let container: Container;

describe("SearchCatalogItemsQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should answer with the page the DAO finds", async () => {
        jest.spyOn(container.get(CATALOG_ITEMS_DAO), "search").mockResolvedValue(ASIIMOV_FOUND);

        const response = await container
            .get(SEARCH_CATALOG_ITEMS_HANDLER)
            .handle(new SearchCatalogItemsQuery({ text: TEXT }));

        expect(response).toEqual(ASIIMOV_FOUND);
    });

    it("Should search the first page of the default size when no page is asked", async () => {
        const searchSpy = jest.spyOn(container.get(CATALOG_ITEMS_DAO), "search").mockResolvedValue(ASIIMOV_FOUND);

        await container.get(SEARCH_CATALOG_ITEMS_HANDLER).handle(new SearchCatalogItemsQuery({ text: TEXT }));

        expect(searchSpy).toHaveBeenCalledWith({ text: TEXT }, { page: FIRST_PAGE, pageSize: DEFAULT_PAGE_SIZE });
    });

    it("Should search the asked page", async () => {
        const searchSpy = jest.spyOn(container.get(CATALOG_ITEMS_DAO), "search").mockResolvedValue(ASIIMOV_FOUND);

        await container
            .get(SEARCH_CATALOG_ITEMS_HANDLER)
            .handle(new SearchCatalogItemsQuery({ text: TEXT, page: PAGE, pageSize: PAGE_SIZE }));

        expect(searchSpy).toHaveBeenCalledWith({ text: TEXT }, { page: PAGE, pageSize: PAGE_SIZE });
    });

    it("Should be asked through the query bus", async () => {
        jest.spyOn(container.get(CATALOG_ITEMS_DAO), "search").mockResolvedValue(ASIIMOV_FOUND);

        const response = await container.get(QUERY_BUS).ask(new SearchCatalogItemsQuery({ text: TEXT }));

        expect(response).toEqual(ASIIMOV_FOUND);
    });
});
