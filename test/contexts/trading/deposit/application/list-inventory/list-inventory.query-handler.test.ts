import type { Container } from "inversify";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { INVENTORY_DAO } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { ListInventoryQuery } from "@/contexts/trading/deposit/application/list-inventory/list-inventory.query";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";

const EMPTY_PAGE = { items: [], page: 1, pageSize: 20, total: 0 };
const ASKED_PAGE = { page: 3, pageSize: 5 };

let container: Container;

describe("ListInventoryQueryHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should read the first page by default", async () => {
        const listSpy = jest.spyOn(container.get(INVENTORY_DAO), "list").mockResolvedValue(EMPTY_PAGE);

        await container.get(QUERY_BUS).ask(new ListInventoryQuery({ accountId: DEPOSITOR_ACCOUNT_ID }));

        expect(listSpy).toHaveBeenCalledWith(DEPOSITOR_ACCOUNT_ID, {
            page: EMPTY_PAGE.page,
            pageSize: EMPTY_PAGE.pageSize,
        });
    });

    it("Should read the asked page", async () => {
        const listSpy = jest.spyOn(container.get(INVENTORY_DAO), "list").mockResolvedValue(EMPTY_PAGE);

        await container.get(QUERY_BUS).ask(new ListInventoryQuery({ accountId: DEPOSITOR_ACCOUNT_ID, ...ASKED_PAGE }));

        expect(listSpy).toHaveBeenCalledWith(DEPOSITOR_ACCOUNT_ID, ASKED_PAGE);
    });

    it("Should answer what the DAO lists", async () => {
        jest.spyOn(container.get(INVENTORY_DAO), "list").mockResolvedValue(EMPTY_PAGE);

        const response = await container
            .get(QUERY_BUS)
            .ask(new ListInventoryQuery({ accountId: DEPOSITOR_ACCOUNT_ID }));

        expect(response).toEqual(EMPTY_PAGE);
    });
});
