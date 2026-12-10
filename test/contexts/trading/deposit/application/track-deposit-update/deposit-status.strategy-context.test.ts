import type { Container } from "inversify";
import {
    ALERT_OUTCOME_STATUS_HANDLER,
    CREDITED_STATUS_HANDLER,
    DEPOSIT_STATUS_STRATEGY,
    LISTED_STATUS_HANDLER,
    NO_OP_STATUS_HANDLER,
    REVERSIBLE_STATUS_HANDLER,
    UNKNOWN_STATUS_HANDLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { DepositStatus } from "@/contexts/trading/deposit/application/deposit-status";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { creditedChangeFromDocs, statusChange } from "./__mocks__/deposit-status-change.mock";

const UNKNOWN_STATUS = 12;
const ALERTING_FROM_DOCS = [
    DepositStatus.TIMED_OUT,
    DepositStatus.DISPUTED,
    DepositStatus.TRADE_REVERSED,
    DepositStatus.TIMED_OUT_BUT_REVERSIBLE,
];
const QUIET = [DepositStatus.CONFIRMING, DepositStatus.SENDING, DepositStatus.SENT];
const ANNOUNCED = [
    { status: DepositStatus.PROCESSING, handler: LISTED_STATUS_HANDLER },
    { status: DepositStatus.COMPLETED_BUT_REVERSIBLE, handler: REVERSIBLE_STATUS_HANDLER },
];

let container: Container;

const stub = (handler: typeof CREDITED_STATUS_HANDLER) =>
    jest.spyOn(container.get(handler), "handle").mockResolvedValue();

describe("DepositStatusStrategyContext", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should hand a credited deposit to the credited handler", async () => {
        const creditedSpy = stub(CREDITED_STATUS_HANDLER);

        await container.get(DEPOSIT_STATUS_STRATEGY).execute(creditedChangeFromDocs());

        expect(creditedSpy).toHaveBeenCalledWith(creditedChangeFromDocs());
    });

    it.each(ALERTING_FROM_DOCS)("Should hand status %i to the alert handler", async (status) => {
        const alertSpy = stub(ALERT_OUTCOME_STATUS_HANDLER);

        await container.get(DEPOSIT_STATUS_STRATEGY).execute(statusChange({ status }));

        expect(alertSpy).toHaveBeenCalledWith(statusChange({ status }));
    });

    it.each(QUIET)("Should hand status %i to the handler that does nothing", async (status) => {
        const noOpSpy = stub(NO_OP_STATUS_HANDLER);

        await container.get(DEPOSIT_STATUS_STRATEGY).execute(statusChange({ status }));

        expect(noOpSpy).toHaveBeenCalledTimes(1);
    });

    it.each(ANNOUNCED)("Should hand status $status to the handler that announces it", async ({ status, handler }) => {
        const announceSpy = stub(handler);

        await container.get(DEPOSIT_STATUS_STRATEGY).execute(statusChange({ status }));

        expect(announceSpy).toHaveBeenCalledWith(statusChange({ status }));
    });

    it("Should hand an unknown status to the fallback", async () => {
        const unknownSpy = stub(UNKNOWN_STATUS_HANDLER);

        await container.get(DEPOSIT_STATUS_STRATEGY).execute(statusChange({ status: UNKNOWN_STATUS }));

        expect(unknownSpy).toHaveBeenCalledTimes(1);
    });

    it("Should hand an update without status to the fallback", async () => {
        const unknownSpy = stub(UNKNOWN_STATUS_HANDLER);

        await container.get(DEPOSIT_STATUS_STRATEGY).execute(statusChange({ status: undefined }));

        expect(unknownSpy).toHaveBeenCalledTimes(1);
    });
});
