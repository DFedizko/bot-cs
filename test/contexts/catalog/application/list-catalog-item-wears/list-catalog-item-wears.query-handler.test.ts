import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { ListCatalogItemWearsQuery } from "@/contexts/catalog/application/list-catalog-item-wears/list-catalog-item-wears.query";
import { CATALOG_ITEM_WEARS_DAO, ITEM_WEARS_HANDLER } from "@/contexts/catalog/external/di/catalog.identifiers";
import { catalogRow } from "../../__builders__/catalog-row.builder";

const MARKET_HASH_NAME = "AWP | Asiimov (Field-Tested)";
const WEARS_FOUND = { items: [catalogRow()], phases: [] };

let container: Container;

describe("ListCatalogItemWearsQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should answer with the wears the DAO lists", async () => {
        jest.spyOn(container.get(CATALOG_ITEM_WEARS_DAO), "listWearsOf").mockResolvedValue(WEARS_FOUND);

        const response = await container
            .get(ITEM_WEARS_HANDLER)
            .handle(new ListCatalogItemWearsQuery({ marketHashName: MARKET_HASH_NAME }));

        expect(response).toEqual(WEARS_FOUND);
    });

    it("Should list the wears of the asked market name", async () => {
        const listSpy = jest.spyOn(container.get(CATALOG_ITEM_WEARS_DAO), "listWearsOf").mockResolvedValue(WEARS_FOUND);

        await container
            .get(ITEM_WEARS_HANDLER)
            .handle(new ListCatalogItemWearsQuery({ marketHashName: MARKET_HASH_NAME }));

        expect(listSpy).toHaveBeenCalledWith(MARKET_HASH_NAME);
    });

    it("Should be asked through the query bus", async () => {
        jest.spyOn(container.get(CATALOG_ITEM_WEARS_DAO), "listWearsOf").mockResolvedValue(WEARS_FOUND);

        const response = await container
            .get(QUERY_BUS)
            .ask(new ListCatalogItemWearsQuery({ marketHashName: MARKET_HASH_NAME }));

        expect(response).toEqual(WEARS_FOUND);
    });
});
