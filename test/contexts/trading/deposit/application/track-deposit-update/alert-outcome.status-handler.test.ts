import type { Container } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { ALERT_OUTCOME_STATUS_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { statusChange } from "./__mocks__/deposit-status-change.mock";

const ALERT_PREFIX = "[DEPOSIT ALERT]";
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
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});

        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(outcome));

        expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining(ALERT_PREFIX));
    });

    it("Should alert only once per deposit and status", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(ALERTING_FROM_DOCS[0]));

        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(ALERTING_FROM_DOCS[0]));

        expect(alertSpy).toHaveBeenCalledTimes(1);
    });

    it("Should alert again when the same deposit reaches another alerting status", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(ALERTING_FROM_DOCS[0]));

        await container.get(ALERT_OUTCOME_STATUS_HANDLER).handle(statusChange(ALERTING_FROM_DOCS[1]));

        expect(alertSpy).toHaveBeenCalledTimes(2);
    });
});
