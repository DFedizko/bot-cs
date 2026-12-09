import type { Container } from "inversify";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { CREDITED_STATUS_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID, DEPOSIT_VALUE } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { creditedChangeFromDocs, REPORTED_AT } from "./__mocks__/deposit-status-change.mock";

let container: Container;

const publishSpyOf = () => jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

describe("CreditedStatusHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should announce the credited deposit", async () => {
        const publishSpy = publishSpyOf();

        await container.get(CREDITED_STATUS_HANDLER).handle(creditedChangeFromDocs());

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: DepositCreditedEvent.EVENT_NAME,
                payload: {
                    accountId: DEPOSITOR_ACCOUNT_ID,
                    depositId: DEPOSIT_ID,
                    coinValue: DEPOSIT_VALUE,
                    reportedAt: REPORTED_AT,
                },
            }),
        ]);
    });

    it("Should announce when CSGOEmpire reported the credit", async () => {
        const publishSpy = publishSpyOf();

        await container.get(CREDITED_STATUS_HANDLER).handle(creditedChangeFromDocs());

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({ payload: expect.objectContaining({ reportedAt: REPORTED_AT }) }),
        ]);
    });

    it("Should announce it without a value when CSGOEmpire sent none", async () => {
        const publishSpy = publishSpyOf();

        await container.get(CREDITED_STATUS_HANDLER).handle(creditedChangeFromDocs({ coinValue: undefined }));

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({ payload: expect.objectContaining({ coinValue: null }) }),
        ]);
    });

    it("Should announce a credit only once", async () => {
        const publishSpy = publishSpyOf();
        await container.get(CREDITED_STATUS_HANDLER).handle(creditedChangeFromDocs());

        await container.get(CREDITED_STATUS_HANDLER).handle(creditedChangeFromDocs());

        expect(publishSpy).toHaveBeenCalledTimes(1);
    });

    it("Should announce it again after a failed publish", async () => {
        const publishSpy = publishSpyOf().mockRejectedValueOnce(new Error("bus down"));
        await expect(container.get(CREDITED_STATUS_HANDLER).handle(creditedChangeFromDocs())).rejects.toThrow();

        await container.get(CREDITED_STATUS_HANDLER).handle(creditedChangeFromDocs());

        expect(publishSpy).toHaveBeenCalledTimes(2);
    });
});
