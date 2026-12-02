import type { Container } from "inversify";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { DEPOSIT_ACTIONS_GATEWAY } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { activeDeposit, DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { depositPath, startDepositsApi } from "./__builders__/deposits-api.builder";

const PATCH = "PATCH";
const NEW_PRICE = 600;
const UNKNOWN_DEPOSIT_ID = 1;
const LISTED = activeDeposit({ status: 2, status_message: "Processing" });

let container: Container;

describe("UpdateDepositPriceHttpController", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should change the price of the deposit", async () => {
        container = depositTestContainer({ deposits: [LISTED] });
        const updateSpy = jest.spyOn(container.get(DEPOSIT_ACTIONS_GATEWAY), "updatePrice");
        const api = await startDepositsApi(container);

        await api.send(PATCH, depositPath(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID), { coinValue: NEW_PRICE });

        expect(updateSpy).toHaveBeenCalledWith(DEPOSIT_ID, NEW_PRICE);
    });

    it("Should answer unprocessable when CSGOEmpire refuses", async () => {
        container = depositTestContainer();
        const api = await startDepositsApi(container);

        const response = await api.send(PATCH, depositPath(DEPOSITOR_ACCOUNT_ID, UNKNOWN_DEPOSIT_ID), {
            coinValue: NEW_PRICE,
        });

        expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    });

    it("Should reject a deposit id that is not a number", async () => {
        container = depositTestContainer();
        const api = await startDepositsApi(container);

        const response = await api.send(PATCH, depositPath(DEPOSITOR_ACCOUNT_ID, "abc"), { coinValue: NEW_PRICE });

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    });
});
