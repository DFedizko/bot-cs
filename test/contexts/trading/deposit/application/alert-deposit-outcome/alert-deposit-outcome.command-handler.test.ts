import type { Container } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { ALERT_DEPOSIT_OUTCOME_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { AlertDepositOutcomeCommand } from "@/contexts/trading/deposit/application/alert-deposit-outcome/alert-deposit-outcome.command";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;
const ALERT_PREFIX = "[DEPOSIT ALERT]";
const ALERTING_FROM_DOCS = [
    { status: 9, statusMessage: "Timed Out" },
    { status: 11, statusMessage: "Disputed" },
    { status: 14, statusMessage: "TradeReversed" },
];
const SENT = { status: 5, statusMessage: "Sent" };
const command = (
    { status, statusMessage }: { status: number; statusMessage: string },
    accountId = DEPOSITOR_ACCOUNT_ID,
) => new AlertDepositOutcomeCommand(accountId, DEPOSIT_ID, status, statusMessage);

let container: Container;

describe("AlertDepositOutcomeCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it.each(ALERTING_FROM_DOCS)("Should alert when the deposit is $statusMessage", async (outcome) => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});

        await container.get(ALERT_DEPOSIT_OUTCOME_HANDLER).handle(command(outcome));

        expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining(ALERT_PREFIX));
    });

    it("Should alert only once per deposit and status", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
        await container.get(ALERT_DEPOSIT_OUTCOME_HANDLER).handle(command(ALERTING_FROM_DOCS[0]!));

        await container.get(ALERT_DEPOSIT_OUTCOME_HANDLER).handle(command(ALERTING_FROM_DOCS[0]!));

        expect(alertSpy).toHaveBeenCalledTimes(1);
    });

    it("Should not alert on a status that needs no attention", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error");

        await container.get(ALERT_DEPOSIT_OUTCOME_HANDLER).handle(command(SENT));

        expect(alertSpy).not.toHaveBeenCalled();
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const alerting = container
            .get(ALERT_DEPOSIT_OUTCOME_HANDLER)
            .handle(command(ALERTING_FROM_DOCS[0]!, OTHER_ACCOUNT_ID));

        await expect(alerting).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
