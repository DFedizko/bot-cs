import type { Container } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { CSG_DEPOSIT_HTTP, DEPOSIT_ACTIONS_GATEWAY } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { DEPOSITABLE_ITEM_ID } from "../../external/http/csgoempire/__mocks__/inventory.mock";
import { DEPOSIT_COIN_VALUE } from "../../external/http/csgoempire/__mocks__/deposit-writes.mock";

const NEW_PRICE = 600;
const DEVELOPMENT = "development";
const ITEMS = [{ itemId: DEPOSITABLE_ITEM_ID, coinValue: DEPOSIT_COIN_VALUE }];
const WRITES = ["createDeposit", "updatePrice", "cancelDeposit", "sellNow", "markAsSent"] as const;

let container: Container;

const actOnEveryWrite = async (): Promise<void> => {
    const gateway = container.get(DEPOSIT_ACTIONS_GATEWAY);
    await gateway.deposit(ITEMS);
    await gateway.updatePrice(DEPOSIT_ID, NEW_PRICE);
    await gateway.cancel(DEPOSIT_ID);
    await gateway.sellNow(DEPOSIT_ID);
    await gateway.markAsSent(DEPOSIT_ID);
};

describe("DepositActionsGatewayDryRunAdapter", () => {
    beforeEach(() => {
        container = depositTestContainer({}, DEVELOPMENT);
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    it("Should never call CSGOEmpire for a write in development", async () => {
        const spies = WRITES.map((write) => jest.spyOn(container.get(CSG_DEPOSIT_HTTP), write));

        await actOnEveryWrite();

        spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    });

    it("Should log each write it skips", async () => {
        const logSpy = jest.spyOn(container.get(LOGGER), "log");

        await actOnEveryWrite();

        expect(logSpy).toHaveBeenCalledTimes(WRITES.length);
    });

    it("Should name the deposit it would have marked as sent", async () => {
        const logSpy = jest.spyOn(container.get(LOGGER), "log");

        await container.get(DEPOSIT_ACTIONS_GATEWAY).markAsSent(DEPOSIT_ID);

        expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(String(DEPOSIT_ID)));
    });
});
