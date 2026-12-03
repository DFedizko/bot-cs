import type { Container } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { UNKNOWN_STATUS_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { statusChange } from "./__mocks__/deposit-status-change.mock";

const UNKNOWN_STATUS = 12;
const TRADE_URL_TOKEN = "token=hi";

let container: Container;

describe("UnknownStatusHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should alert on a status it doesn't know", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});

        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: UNKNOWN_STATUS }));

        expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining(String(UNKNOWN_STATUS)));
    });

    it("Should redact the trade URL token from the raw event it alerts with", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});

        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: UNKNOWN_STATUS }));

        expect(alertSpy).not.toHaveBeenCalledWith(expect.stringContaining(TRADE_URL_TOKEN));
    });

    it("Should alert only once per deposit and unknown status", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: UNKNOWN_STATUS }));

        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: UNKNOWN_STATUS }));

        expect(alertSpy).toHaveBeenCalledTimes(1);
    });

    it("Should stay silent on an update without status", async () => {
        const alertSpy = jest.spyOn(container.get(LOGGER), "error");

        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: undefined }));

        expect(alertSpy).not.toHaveBeenCalled();
    });
});
