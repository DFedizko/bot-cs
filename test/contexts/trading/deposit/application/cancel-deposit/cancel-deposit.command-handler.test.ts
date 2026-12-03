import type { Container } from "inversify";
import {
    CANCEL_DEPOSIT_HANDLER,
    DEPOSIT_ACTIONS_GATEWAY,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { CancelDepositCommand } from "@/contexts/trading/deposit/application/cancel-deposit/cancel-deposit.command";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;

let container: Container;

describe("CancelDepositCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should cancel the deposit", async () => {
        const cancelSpy = jest.spyOn(container.get(DEPOSIT_ACTIONS_GATEWAY), "cancel");

        await container.get(CANCEL_DEPOSIT_HANDLER).handle(new CancelDepositCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID));

        expect(cancelSpy).toHaveBeenCalledWith(DEPOSIT_ID);
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const cancelling = container
            .get(CANCEL_DEPOSIT_HANDLER)
            .handle(new CancelDepositCommand(OTHER_ACCOUNT_ID, DEPOSIT_ID));

        await expect(cancelling).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
