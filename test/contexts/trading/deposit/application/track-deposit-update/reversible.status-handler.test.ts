import type { Container } from "inversify";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { REVERSIBLE_STATUS_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { REPORTED_AT, statusChange } from "./__mocks__/deposit-status-change.mock";

const WINDOW_ENDS_AT = Date.parse("2026-12-16T12:00:00.000Z");

let container: Container;

describe("ReversibleStatusHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it.each([
        [WINDOW_ENDS_AT, WINDOW_ENDS_AT],
        [undefined, null],
    ])("Should announce the sale reversible until %p", async (endsAt, announced) => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

        await container
            .get(REVERSIBLE_STATUS_HANDLER)
            .handle(statusChange({ status: 13, reversalWindowEndsAt: endsAt }));

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: DepositReversibleEvent.EVENT_NAME,
                payload: {
                    accountId: DEPOSITOR_ACCOUNT_ID,
                    depositId: DEPOSIT_ID,
                    reversalWindowEndsAt: announced,
                    reportedAt: REPORTED_AT,
                },
            }),
        ]);
    });
});
