import type { Container } from "inversify";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import {
    DEPOSIT_ACTIONS_GATEWAY,
    DEPOSIT_ITEMS_HANDLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { DepositItemsCommand } from "@/contexts/trading/deposit/application/deposit-items/deposit-items.command";
import { ItemsDepositedEvent } from "@/contexts/trading/deposit/application/deposit-items/items-deposited.event";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSITABLE_ITEM_ID } from "../../external/http/csgoempire/__mocks__/inventory.mock";
import { DEPOSIT_COIN_VALUE } from "../../external/http/csgoempire/__mocks__/deposit-writes.mock";

const OTHER_ACCOUNT_ID = 1;
const ITEMS = [{ itemId: DEPOSITABLE_ITEM_ID, coinValue: DEPOSIT_COIN_VALUE }];

let container: Container;

describe("DepositItemsCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should deposit the items at their coin value", async () => {
        const depositSpy = jest.spyOn(container.get(DEPOSIT_ACTIONS_GATEWAY), "deposit");

        await container.get(DEPOSIT_ITEMS_HANDLER).handle(new DepositItemsCommand(DEPOSITOR_ACCOUNT_ID, ITEMS));

        expect(depositSpy).toHaveBeenCalledWith(ITEMS);
    });

    it("Should announce the deposit so the reconciler wakes up", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

        await container.get(DEPOSIT_ITEMS_HANDLER).handle(new DepositItemsCommand(DEPOSITOR_ACCOUNT_ID, ITEMS));

        expect(publishSpy).toHaveBeenCalledWith([expect.any(ItemsDepositedEvent)]);
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const depositSpy = jest.spyOn(container.get(DEPOSIT_ACTIONS_GATEWAY), "deposit");

        const depositing = container
            .get(DEPOSIT_ITEMS_HANDLER)
            .handle(new DepositItemsCommand(OTHER_ACCOUNT_ID, ITEMS));

        await expect(depositing).rejects.toBeInstanceOf(UnknownAccountError);
        expect(depositSpy).not.toHaveBeenCalled();
    });
});
