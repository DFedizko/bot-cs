import type { Container } from "inversify";
import { DEPOSIT_RECONCILER, ON_ITEMS_DEPOSITED } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { ItemsDepositedEvent } from "@/contexts/trading/deposit/application/deposit-items/items-deposited.event";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

let container: Container;

describe("OnItemsDepositedReconcile", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should listen to deposited items", () => {
        const subscribed = container.get(ON_ITEMS_DEPOSITED).subscribedTo();

        expect(subscribed).toBe(ItemsDepositedEvent.EVENT_NAME);
    });

    it("Should wake the reconciler of the account", async () => {
        const reconcileSpy = jest.spyOn(container.get(DEPOSIT_RECONCILER), "reconcile").mockResolvedValue();

        await container
            .get(ON_ITEMS_DEPOSITED)
            .on(new ItemsDepositedEvent({ accountId: DEPOSITOR_ACCOUNT_ID, itemIds: [DEPOSIT_ID] }));

        expect(reconcileSpy).toHaveBeenCalledWith(DEPOSITOR_ACCOUNT_ID);
    });
});
