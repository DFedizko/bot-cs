import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { ON_DEPOSIT_CREDITED } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { SynchronizeAccountCommand } from "@/contexts/trading/bidding/application/synchronize-account/synchronize-account.command";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";

const ACCOUNT_ID = 12345678;
const ACCOUNT_NAME = "example_user";
const BALANCE = 0;
const OTHER_ACCOUNT_ID = 1;
const DEPOSIT_ID = 370209840;
const COIN_VALUE = 326;
const credited = (accountId = ACCOUNT_ID) =>
    new DepositCreditedEvent({ accountId, depositId: DEPOSIT_ID, coinValue: COIN_VALUE, reportedAt: null });

let container: Container;

describe("OnDepositCreditedSynchronizeAccount", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should listen to credited deposits", () => {
        const subscribed = container.get(ON_DEPOSIT_CREDITED).subscribedTo();

        expect(subscribed).toBe(DepositCreditedEvent.EVENT_NAME);
    });

    it("Should synchronize the account with its fresh CSGOEmpire balance", async () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_DEPOSIT_CREDITED).on(credited());

        expect(dispatchSpy).toHaveBeenCalledWith(new SynchronizeAccountCommand(ACCOUNT_ID, ACCOUNT_NAME, BALANCE));
    });

    it("Should not synchronize when the credit is for another account", async () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_DEPOSIT_CREDITED).on(credited(OTHER_ACCOUNT_ID));

        expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it("Should log a credit for another account at debug", async () => {
        jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_DEPOSIT_CREDITED).on(credited(OTHER_ACCOUNT_ID));

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.ACCOUNT_SYNC_IGNORED)).toEqual([
            {
                level: "debug",
                event: BIDDING_LOG_EVENTS.ACCOUNT_SYNC_IGNORED,
                fields: { creditedAccountId: OTHER_ACCOUNT_ID },
            },
        ]);
    });
});
