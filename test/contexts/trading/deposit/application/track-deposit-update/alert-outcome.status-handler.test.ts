import { alertsOf } from "@/__builders__/alerts.builder";
import { DEPOSIT_ALERT } from "@/contexts/trading/deposit/application/deposit-alert";
import type { Container } from "inversify";
import { ALERT_OUTCOME_STATUS_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { statusChange } from "./__mocks__/deposit-status-change.mock";

const ALERTING_FROM_DOCS = [
    { status: 9, statusMessage: "Timed Out" },
    { status: 11, statusMessage: "Disputed" },
    { status: 14, statusMessage: "TradeReversed" },
    { status: 15, statusMessage: "TimedOutButReversible" },
];

let container: Container;

describe("AlertOutcomeStatusHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it.each(ALERTING_FROM_DOCS)("Should alert when the deposit is $statusMessage", async (outcome) => {
        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(outcome));

        expect(alertsOf(container, DEPOSIT_ALERT)).toContainEqual(expect.objectContaining({ level: "error" }));
    });

    it("Should alert only once per deposit and status", async () => {
        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(ALERTING_FROM_DOCS[0]));

        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(ALERTING_FROM_DOCS[0]));

        expect(alertsOf(container, DEPOSIT_ALERT)).toHaveLength(1);
    });

    it("Should alert again when the same deposit reaches another alerting status", async () => {
        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(ALERTING_FROM_DOCS[0]));

        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(ALERTING_FROM_DOCS[1]));

        expect(alertsOf(container, DEPOSIT_ALERT)).toHaveLength(2);
    });
});
