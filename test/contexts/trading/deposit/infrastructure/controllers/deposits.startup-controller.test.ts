import { logged } from "@/__builders__/logged.builder";
import { DEPOSIT_LOG_EVENTS } from "@/contexts/trading/deposit/application/deposit.log-events";
import type { Container } from "inversify";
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
        await container.get(DEPOSITS_STARTUP_CONTROLLER).resume(OTHER_ACCOUNT_ID);

        expect(logged(container).entriesOf(DEPOSIT_LOG_EVENTS.RESUME_FAILED)[0]?.fields).toEqual({
            accountId: OTHER_ACCOUNT_ID,
        });
    });
});
