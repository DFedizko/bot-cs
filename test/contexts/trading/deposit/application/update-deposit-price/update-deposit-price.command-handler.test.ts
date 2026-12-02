import type { Container } from "inversify";
import {
    DEPOSIT_ACTIONS_GATEWAY,
    UPDATE_DEPOSIT_PRICE_HANDLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { UpdateDepositPriceCommand } from "@/contexts/trading/deposit/application/update-deposit-price/update-deposit-price.command";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;
const NEW_PRICE = 600;

let container: Container;

describe("UpdateDepositPriceCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should change the deposit's price", async () => {
        const updateSpy = jest.spyOn(container.get(DEPOSIT_ACTIONS_GATEWAY), "updatePrice");
        const command = new UpdateDepositPriceCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, NEW_PRICE);

        await container.get(UPDATE_DEPOSIT_PRICE_HANDLER).handle(command);

        expect(updateSpy).toHaveBeenCalledWith(DEPOSIT_ID, NEW_PRICE);
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const command = new UpdateDepositPriceCommand(OTHER_ACCOUNT_ID, DEPOSIT_ID, NEW_PRICE);

        const updating = container.get(UPDATE_DEPOSIT_PRICE_HANDLER).handle(command);

        await expect(updating).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
