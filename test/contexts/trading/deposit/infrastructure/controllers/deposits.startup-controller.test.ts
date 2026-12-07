import type { Container } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    DEPOSIT_RECONCILER,
    DEPOSITS_STARTUP_CONTROLLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";

const OTHER_ACCOUNT_ID = 1;

let container: Container;

describe("DepositsStartupController", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should reconcile the account's deposits once at startup", async () => {
        const reconcileSpy = jest.spyOn(container.get(DEPOSIT_RECONCILER), "reconcile").mockResolvedValue();

        await container.get(DEPOSITS_STARTUP_CONTROLLER).resume(DEPOSITOR_ACCOUNT_ID);

        expect(reconcileSpy).toHaveBeenCalledTimes(1);
    });

    it("Should log instead of failing the startup", async () => {
        const logSpy = jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});

        await container.get(DEPOSITS_STARTUP_CONTROLLER).resume(OTHER_ACCOUNT_ID);

        expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(String(OTHER_ACCOUNT_ID)));
    });
});
