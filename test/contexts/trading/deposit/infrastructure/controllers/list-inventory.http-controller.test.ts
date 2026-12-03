import type { Container } from "inversify";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSITABLE_ITEM_ID } from "../../external/http/csgoempire/__mocks__/inventory.mock";
import { inventoryPath, startDepositsApi } from "./__builders__/deposits-api.builder";

const GET = "GET";
const OTHER_ACCOUNT_ID = 1;

let container: Container;

describe("ListInventoryHttpController", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer the page of items the account can deposit", async () => {
        const api = await startDepositsApi(container);

        const response = await api.send(GET, inventoryPath(DEPOSITOR_ACCOUNT_ID));

        expect(JSON.parse(response.body)).toMatchObject({
            items: [{ itemId: DEPOSITABLE_ITEM_ID }],
            page: 1,
            total: 1,
        });
    });

    it("Should read the asked page", async () => {
        const api = await startDepositsApi(container);

        const response = await api.send(GET, `${inventoryPath(DEPOSITOR_ACCOUNT_ID)}?page=2`);

        expect(JSON.parse(response.body)).toMatchObject({ items: [], page: 2 });
    });

    it("Should reject a page below the first", async () => {
        const api = await startDepositsApi(container);

        const response = await api.send(GET, `${inventoryPath(DEPOSITOR_ACCOUNT_ID)}?page=0`);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should answer not found for an account the bot doesn't sell for", async () => {
        const api = await startDepositsApi(container);

        const response = await api.send(GET, inventoryPath(OTHER_ACCOUNT_ID));

        expect(response.status).toBe(HttpStatus.NOT_FOUND);
    });
});
