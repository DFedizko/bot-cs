import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import { ShowProfitOverTimeQuery } from "@/contexts/trade-records/application/show-profit-over-time/show-profit-over-time.query";
import { ACCOUNT_ID } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { savedLedger } from "../__builders__/trade-ledger.builder";
import { creditedOn } from "../__builders__/dashboard-trades.builder";

const UTC = "UTC";
const FROM = Date.parse("2026-12-08T00:00:00.000Z");
const TO = Date.parse("2026-12-11T23:00:00.000Z");
const CREDITED_AT = Date.parse("2026-12-10T12:00:00.000Z");
const CREDITED_CENTS = 1200;
const EUR_PROFIT = 112;

const chartIn = (currency?: UserCurrency) =>
    container
        .get(QUERY_BUS)
        .ask(new ShowProfitOverTimeQuery({ accountId: ACCOUNT_ID, from: FROM, to: TO, timeZone: UTC, currency }));

const ledger = () =>
    savedLedger(container, [creditedOn({ purchaseId: 1, creditedAt: CREDITED_AT, creditedCents: CREDITED_CENTS })]);

let container: Container;

describe("ShowProfitOverTimeQueryHandler in a currency", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should chart each bucket's profit in the minor units of the asked currency", async () => {
        await ledger();

        const chart = await chartIn(UserCurrency.EUR);

        expect(chart.buckets).toEqual([
            { bucket: "2026-12-08", profitCents: 0 },
            { bucket: "2026-12-09", profitCents: 0 },
            { bucket: "2026-12-10", profitCents: EUR_PROFIT },
            { bucket: "2026-12-11", profitCents: 0 },
        ]);
    });

    it("Should name the currency of the amounts", async () => {
        await ledger();

        const chart = await chartIn(UserCurrency.EUR);

        expect(chart.currency).toBe(UserCurrency.EUR);
    });

    it("Should name no currency when none is asked", async () => {
        await ledger();

        const chart = await chartIn();

        expect("currency" in chart).toBe(false);
    });
});
