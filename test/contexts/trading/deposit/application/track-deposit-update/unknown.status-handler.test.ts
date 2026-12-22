import { alertsOf } from "@/__builders__/alerts.builder";
import { DEPOSIT_ALERT } from "@/contexts/trading/deposit/application/deposit-alert";
import type { Container } from "inversify";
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
        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: UNKNOWN_STATUS }));

        expect(alertsOf(container, DEPOSIT_ALERT)[0]?.fields.status).toBe(UNKNOWN_STATUS);
    });

    it("Should redact the trade URL token from the raw event it alerts with", async () => {
        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: UNKNOWN_STATUS }));

        expect(JSON.stringify(alertsOf(container, DEPOSIT_ALERT))).not.toContain(TRADE_URL_TOKEN);
    });

    it("Should alert only once per deposit and unknown status", async () => {
        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: UNKNOWN_STATUS }));

        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: UNKNOWN_STATUS }));

        expect(alertsOf(container, DEPOSIT_ALERT)).toHaveLength(1);
    });

    it("Should stay silent on an update without status", async () => {
        await container.get(UNKNOWN_STATUS_HANDLER).handle(statusChange({ status: undefined }));

        expect(alertsOf(container, DEPOSIT_ALERT)).toEqual([]);
    });
});
