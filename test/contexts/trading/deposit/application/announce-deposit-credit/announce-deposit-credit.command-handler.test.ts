import type { Container } from "inversify";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { ANNOUNCE_DEPOSIT_CREDIT_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { AnnounceDepositCreditCommand } from "@/contexts/trading/deposit/application/announce-deposit-credit/announce-deposit-credit.command";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID, DEPOSIT_VALUE } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;
const command = (accountId = DEPOSITOR_ACCOUNT_ID) =>
    new AnnounceDepositCreditCommand(accountId, DEPOSIT_ID, DEPOSIT_VALUE);

let container: Container;

describe("AnnounceDepositCreditCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should announce the credited deposit", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

        await container.get(ANNOUNCE_DEPOSIT_CREDIT_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: DepositCreditedEvent.EVENT_NAME,
                payload: { accountId: DEPOSITOR_ACCOUNT_ID, depositId: DEPOSIT_ID, coinValue: DEPOSIT_VALUE },
            }),
        ]);
    });

    it("Should announce a credit only once", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();
        await container.get(ANNOUNCE_DEPOSIT_CREDIT_HANDLER).handle(command());

        await container.get(ANNOUNCE_DEPOSIT_CREDIT_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledTimes(1);
    });

    it("Should announce it again after a failed publish", async () => {
        const publishSpy = jest
            .spyOn(container.get(ASYNC_EVENT_BUS), "publish")
            .mockRejectedValueOnce(new Error("bus down"))
            .mockResolvedValue();
        await expect(container.get(ANNOUNCE_DEPOSIT_CREDIT_HANDLER).handle(command())).rejects.toThrow();

        await container.get(ANNOUNCE_DEPOSIT_CREDIT_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledTimes(2);
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const announcing = container.get(ANNOUNCE_DEPOSIT_CREDIT_HANDLER).handle(command(OTHER_ACCOUNT_ID));

        await expect(announcing).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
