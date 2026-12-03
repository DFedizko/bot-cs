import type { Container } from "inversify";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { DEPOSIT_ACTIONS_GATEWAY } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { MAX_ITEMS_PER_DEPOSIT } from "@/contexts/trading/deposit/external/validation/deposit.fields";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSITABLE_ITEM_ID } from "../../external/http/csgoempire/__mocks__/inventory.mock";
import { depositsPath, startDepositsApi } from "./__builders__/deposits-api.builder";

const POST = "POST";
const PRICE = 3500;
const ITEM = { itemId: DEPOSITABLE_ITEM_ID, coinValue: PRICE };

let container: Container;

describe("DepositItemsHttpController", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should deposit the items at their prices", async () => {
        const depositSpy = jest.spyOn(container.get(DEPOSIT_ACTIONS_GATEWAY), "deposit");
        const api = await startDepositsApi(container);

        const response = await api.send(POST, depositsPath(DEPOSITOR_ACCOUNT_ID), { items: [ITEM] });

        expect(response.status).toBe(HttpStatus.OK);
        expect(depositSpy).toHaveBeenCalledWith([ITEM]);
    });

    it("Should reject a deposit without items", async () => {
        const api = await startDepositsApi(container);

        const response = await api.send(POST, depositsPath(DEPOSITOR_ACCOUNT_ID), { items: [] });

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should reject more items than one deposit takes", async () => {
        const api = await startDepositsApi(container);
        const items = Array.from({ length: MAX_ITEMS_PER_DEPOSIT + 1 }, () => ITEM);

        const response = await api.send(POST, depositsPath(DEPOSITOR_ACCOUNT_ID), { items });

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should reject a price that is not above zero", async () => {
        const api = await startDepositsApi(container);

        const response = await api.send(POST, depositsPath(DEPOSITOR_ACCOUNT_ID), {
            items: [{ ...ITEM, coinValue: 0 }],
        });

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });
});
