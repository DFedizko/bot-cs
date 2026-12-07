import type { Container } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { ALERT_DEPOSIT_FAILURE_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import type { DepositFailureNotice } from "@/contexts/trading/deposit/application/alert-deposit-failure/deposit-failure-notice";
import { AlertDepositFailureCommand } from "@/contexts/trading/deposit/application/alert-deposit-failure/alert-deposit-failure.command";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";

const OTHER_ACCOUNT_ID = 1;
const ALERT_PREFIX = "[DEPOSIT ALERT]";
const ITEM_ID_FROM_DOCS = 3731677704;
const ERROR_KEY_FROM_DOCS = "insufficient_balance";
const UNKNOWN_TEXT = "unknown";

let container: Container;

const command = (
    failures: DepositFailureNotice[] = [{ itemId: ITEM_ID_FROM_DOCS, errorKey: ERROR_KEY_FROM_DOCS }],
    accountId = DEPOSITOR_ACCOUNT_ID,
) => new AlertDepositFailureCommand({ accountId, failures });

describe("AlertDepositFailureCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should alert with the item and CSGOEmpire's reason", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});

        await container.get(ALERT_DEPOSIT_FAILURE_HANDLER).handle(command());

        expect(alertSpy).toHaveBeenCalledWith(
            expect.stringMatching(new RegExp(`\\[DEPOSIT ALERT\\].*${ITEM_ID_FROM_DOCS}.*${ERROR_KEY_FROM_DOCS}`)),
        );
    });

    it("Should alert with unknown fields when CSGOEmpire sent none", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});

        await container.get(ALERT_DEPOSIT_FAILURE_HANDLER).handle(command([{}]));

        expect(alertSpy).toHaveBeenCalledWith(
            expect.stringContaining(`${ALERT_PREFIX} Deposit of item ${UNKNOWN_TEXT}`),
        );
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const alerting = container.get(ALERT_DEPOSIT_FAILURE_HANDLER).handle(command([], OTHER_ACCOUNT_ID));

        await expect(alerting).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
