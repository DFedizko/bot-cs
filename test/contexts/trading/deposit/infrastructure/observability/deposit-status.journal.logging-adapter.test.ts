import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { DEPOSIT_LOG_EVENTS } from "@/contexts/trading/deposit/application/deposit.log-events";
import { DepositStatusSource } from "@/contexts/trading/deposit/application/deposit-status.journal";
import type { DepositStatusChange } from "@/contexts/trading/deposit/application/track-deposit-update/deposit-status-change";
import { DEPOSIT_STATUS_JOURNAL } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { REPORTED_AT, statusChange } from "../../application/track-deposit-update/__mocks__/deposit-status-change.mock";

const OTHER_DEPOSIT_ID = 292732111;
const SECOND_MS = 1000;
const MARKET_NAME = "AK-47 | Redline (Field-Tested)";
const WINDOW_ENDS_AT = Date.parse("2026-12-09T15:10:00Z");
const SENDING = 3;
const SENT = 5;
const REVERSIBLE = 13;

const observe = (overrides: Partial<DepositStatusChange> = {}) =>
    container.get(DEPOSIT_STATUS_JOURNAL).observe(statusChange(overrides), DepositStatusSource.LIVE);
const changes = () => logged(container).entriesOf(DEPOSIT_LOG_EVENTS.STATUS_CHANGED);
const statuses = () => changes().map(({ fields }) => [fields.previousStatus, fields.status]);

let container: Container;

describe("DepositStatusJournalLoggingAdapter", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should log a status with CSGOEmpire's message, the window's end and when it was reported", () => {
        observe({
            status: REVERSIBLE,
            statusMessage: "Completed But Reversible",
            marketName: MARKET_NAME,
            reversalWindowEndsAt: WINDOW_ENDS_AT,
        });

        expect(changes()).toEqual([
            {
                level: "info",
                event: DEPOSIT_LOG_EVENTS.STATUS_CHANGED,
                fields: {
                    accountId: DEPOSITOR_ACCOUNT_ID,
                    depositId: DEPOSIT_ID,
                    marketHashName: MARKET_NAME,
                    status: REVERSIBLE,
                    statusMessage: "Completed But Reversible",
                    previousStatus: null,
                    reversalWindowEndsAt: "2026-12-09T15:10:00.000Z",
                    reportedAt: "2026-12-02T14:46:24.000Z",
                    source: "live",
                },
            },
        ]);
    });

    it("Should leave null what CSGOEmpire did not say", () => {
        observe({ statusMessage: undefined, reportedAt: undefined });

        expect(changes()[0]?.fields).toMatchObject({
            marketHashName: null,
            statusMessage: null,
            reversalWindowEndsAt: null,
            reportedAt: null,
        });
    });

    it("Should still log a status whose time cannot be read", () => {
        observe({ status: SENDING, reportedAt: Number.NaN });

        expect(changes()[0]?.fields).toMatchObject({ status: SENDING, reportedAt: null });
    });

    it("Should name the status a deposit had before", () => {
        observe({ status: SENDING });

        observe({ status: SENT, reportedAt: REPORTED_AT + SECOND_MS });

        expect(statuses()).toEqual([
            [null, SENDING],
            [SENDING, SENT],
        ]);
    });

    it("Should not repeat a status it already logged", () => {
        observe({ status: SENDING });

        observe({ status: SENDING, reportedAt: REPORTED_AT + SECOND_MS });

        expect(changes()).toHaveLength(1);
    });

    it("Should follow each deposit on its own", () => {
        observe({ status: SENDING });

        observe({ status: SENDING, depositId: OTHER_DEPOSIT_ID });

        expect(changes()).toHaveLength(2);
    });

    it("Should ignore an older status that arrives after a newer one", () => {
        observe({ status: SENT, reportedAt: REPORTED_AT + SECOND_MS });

        observe({ status: SENDING, reportedAt: REPORTED_AT });

        expect(statuses()).toEqual([[null, SENT]]);
    });

    it("Should ignore an old status even when the newer one only repeated what was logged", () => {
        observe({ status: SENT, reportedAt: REPORTED_AT });
        observe({ status: SENT, reportedAt: REPORTED_AT + 2 * SECOND_MS });

        observe({ status: SENDING, reportedAt: REPORTED_AT + SECOND_MS });

        expect(statuses()).toEqual([[null, SENT]]);
    });

    it("Should log nothing for an update without a status", () => {
        observe({ status: undefined });

        expect(changes()).toEqual([]);
    });

    it("Should send the raw message to debug, once per change", () => {
        observe({ raw: { id: DEPOSIT_ID, status: SENDING } });

        observe({ raw: { id: DEPOSIT_ID, status: SENDING } });

        expect(logged(container).entriesOf(DEPOSIT_LOG_EVENTS.RAW_STATUS)).toEqual([
            {
                level: "debug",
                event: DEPOSIT_LOG_EVENTS.RAW_STATUS,
                fields: { depositId: DEPOSIT_ID, source: "live", raw: { id: DEPOSIT_ID, status: SENDING } },
            },
        ]);
    });
});
