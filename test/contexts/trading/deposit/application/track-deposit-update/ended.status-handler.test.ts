import type { Container } from "inversify";
import { ASYNC_EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    ALERT_OUTCOME_STATUS_HANDLER,
    DEPOSIT_STATUS_STRATEGY,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { REPORTED_AT, statusChange } from "./__mocks__/deposit-status-change.mock";

const ENDINGS_FROM_DOCS = [
    { status: 8, ending: DepositEnding.CANCELLED },
    { status: 9, ending: DepositEnding.TIMED_OUT },
    { status: 11, ending: DepositEnding.DISPUTED },
    { status: 14, ending: DepositEnding.REVERSED },
];
const ALERTING_ENDINGS = ENDINGS_FROM_DOCS.filter(({ ending }) => ending !== DepositEnding.CANCELLED);
const ALERT_PREFIX = "[DEPOSIT ALERT]";
const DISPUTED = 11;
const LOG_DOWN = "log down";

let container: Container;

describe("EndedStatusHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it.each(ENDINGS_FROM_DOCS)("Should announce a deposit with status $status ended $ending", async (outcome) => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

        await container.get(DEPOSIT_STATUS_STRATEGY).execute(statusChange({ status: outcome.status }));

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: DepositEndedEvent.EVENT_NAME,
                payload: {
                    accountId: DEPOSITOR_ACCOUNT_ID,
                    depositId: DEPOSIT_ID,
                    ending: outcome.ending,
                    reportedAt: REPORTED_AT,
                },
            }),
        ]);
    });

    it.each(ALERTING_ENDINGS)("Should still alert a deposit that ended $ending", async ({ status }) => {
        jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();
        const alertSpy = jest.spyOn(container.get(LOGGER), "error");

        await container.get(DEPOSIT_STATUS_STRATEGY).execute(statusChange({ status }));

        expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining(ALERT_PREFIX));
    });

    it("Should surface the alert's failure even when the announcement fails too", async () => {
        jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockRejectedValue(new Error("bus down"));
        jest.spyOn(container.get(ALERT_OUTCOME_STATUS_HANDLER), "handle").mockRejectedValue(new Error(LOG_DOWN));

        const handled = container.get(DEPOSIT_STATUS_STRATEGY).execute(statusChange({ status: DISPUTED }));

        await expect(handled).rejects.toThrow(LOG_DOWN);
    });

    it("Should announce the ended deposit even when its alert fails", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();
        jest.spyOn(container.get(ALERT_OUTCOME_STATUS_HANDLER), "handle").mockRejectedValue(new Error("log down"));

        await container
            .get(DEPOSIT_STATUS_STRATEGY)
            .execute(statusChange({ status: DISPUTED }))
            .catch(() => undefined);

        expect(publishSpy).toHaveBeenCalledTimes(1);
    });
});
