import { ListCatalogItemWearsQuery } from "@/contexts/catalog/application/list-catalog-item-wears/list-catalog-item-wears.query";

const MARKET_HASH_NAME = "AWP | Asiimov (Field-Tested)";
const QUERY_NAME = "list_catalog_item_wears";

describe("ListCatalogItemWearsQuery", () => {
    it("Should be named after the list catalog item wears use case", () => {
        const query = new ListCatalogItemWearsQuery({ marketHashName: MARKET_HASH_NAME });

        expect(query.name).toBe(QUERY_NAME);
    });

    it("Should carry the market name the driver asked", () => {
        const query = new ListCatalogItemWearsQuery({ marketHashName: MARKET_HASH_NAME });

        expect({ ...query }).toEqual({ name: QUERY_NAME, marketHashName: MARKET_HASH_NAME });
    });
});
