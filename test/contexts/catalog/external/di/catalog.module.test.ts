import type { Container } from "inversify";
import { HttpClientFetchAdapter } from "@/packages/external/http/client/http-client.fetch-adapter";
import { BYMYKEL_HTTP_CLIENT } from "@/contexts/catalog/external/di/catalog.identifiers";
import { catalogContainer, type CatalogEnv } from "./__builders__/catalog-container.builder";

const ENVIRONMENTS: CatalogEnv[] = ["development", "production"];

let container: Container;

describe.each(ENVIRONMENTS)("CatalogModule in %s", (nodeEnv) => {
    beforeEach(() => {
        container = catalogContainer(nodeEnv);
    });

    it("Should download the catalog files with fetch, which keeps no copy of the large bodies it read", () => {
        const client = container.get(BYMYKEL_HTTP_CLIENT);

        expect(client).toBeInstanceOf(HttpClientFetchAdapter);
    });
});
