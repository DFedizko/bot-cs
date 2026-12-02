import type { Container } from "inversify";
import { HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { freePort } from "@/packages/external/http/__builders__/free-port.builder";
import {
    CATALOG_LOADING_CONTROLLER,
    ITEM_WEARS_CONTROLLER,
    SEARCH_CATALOG_ITEMS_CONTROLLER,
} from "@/contexts/catalog/external/di/catalog.identifiers";

type ApiResponse = { status: number; body: unknown };

export type CatalogApi = {
    search(query: string): Promise<ApiResponse>;
    wearsOf(query: string): Promise<ApiResponse>;
};

const ITEMS_PATH = "/catalog/items";
const WEARS_PATH = "/catalog/items/wears";

export const loadCatalog = async (container: Container): Promise<void> =>
    (await container.getAsync(CATALOG_LOADING_CONTROLLER)).start();

export const startCatalogApi = async (container: Container): Promise<CatalogApi> => {
    jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    await container.getAsync(SEARCH_CATALOG_ITEMS_CONTROLLER);
    await container.getAsync(ITEM_WEARS_CONTROLLER);
    const port = freePort();
    container.get(HTTP_SERVER).listen(port);
    const ask = async (path: string, query: string): Promise<ApiResponse> => {
        const response = await fetch(`http://localhost:${port}${path}?${query}`);
        return { status: response.status, body: await response.json() };
    };
    return {
        search: (query) => ask(ITEMS_PATH, query),
        wearsOf: (query) => ask(WEARS_PATH, query),
    };
};
