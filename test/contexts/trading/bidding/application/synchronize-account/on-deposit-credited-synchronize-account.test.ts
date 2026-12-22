import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { ON_DEPOSIT_CREDITED } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ResynchronizeAccountCommand } from "@/contexts/trading/bidding/application/synchronize-account/resynchronize-account.command";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";

const ACCOUNT_ID = 12345678;
const DEPOSIT_ID = 370209840;
const COIN_VALUE = 326;

let container: Container;

describe("OnDepositCreditedSynchronizeAccount", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should listen to credited deposits", () => {
        const subscribed = container.get(ON_DEPOSIT_CREDITED).subscribedTo();

        expect(subscribed).toBe(DepositCreditedEvent.EVENT_NAME);
    });

    it("Should resynchronize the credited account", async () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
        const deposit = { accountId: ACCOUNT_ID, depositId: DEPOSIT_ID, coinValue: COIN_VALUE, reportedAt: null };

        await container.get(ON_DEPOSIT_CREDITED).on(new DepositCreditedEvent(deposit));

        expect(dispatchSpy.mock.calls).toEqual([[new ResynchronizeAccountCommand(ACCOUNT_ID)]]);
    });
});
