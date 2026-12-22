import { alertsOf } from "@/__builders__/alerts.builder";
import { DEPOSIT_ALERT } from "@/contexts/trading/deposit/application/deposit-alert";
import type { Container } from "inversify";
import { ALERT_DEPOSIT_FAILURE_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import type { DepositFailureNotice } from "@/contexts/trading/deposit/application/alert-deposit-failure/deposit-failure-notice";
import { AlertDepositFailureCommand } from "@/contexts/trading/deposit/application/alert-deposit-failure/alert-deposit-failure.command";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";

const OTHER_ACCOUNT_ID = 1;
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
        await container.get(ALERT_DEPOSIT_FAILURE_HANDLER).handle(command());

        expect(alertsOf(container, DEPOSIT_ALERT)).toEqual([
            expect.objectContaining({
                fields: expect.objectContaining({ itemId: ITEM_ID_FROM_DOCS, errorKey: ERROR_KEY_FROM_DOCS }),
            }),
        ]);
    });

    it("Should alert with unknown fields when CSGOEmpire sent none", async () => {
        await container.get(ALERT_DEPOSIT_FAILURE_HANDLER).handle(command([{}]));

        expect(alertsOf(container, DEPOSIT_ALERT)[0]?.fields).toMatchObject({
            itemId: UNKNOWN_TEXT,
            errorKey: UNKNOWN_TEXT,
        });
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const alerting = container.get(ALERT_DEPOSIT_FAILURE_HANDLER).handle(command([], OTHER_ACCOUNT_ID));

        await expect(alerting).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
