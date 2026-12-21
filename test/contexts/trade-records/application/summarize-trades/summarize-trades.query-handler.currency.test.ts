import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import { SummarizeTradesQuery } from "@/contexts/trade-records/application/summarize-trades/summarize-trades.query";
import { ACCOUNT_ID } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { savedLedger } from "../__builders__/trade-ledger.builder";
import { creditedOn, openTrade } from "../__builders__/dashboard-trades.builder";

const UTC = "UTC";
const FROM = Date.parse("2026-12-10T12:00:00.000Z");
const TO = Date.parse("2026-12-12T12:00:00.000Z");
const COST_CENTS = 1000;
const CREDITED_CENTS = 1200;
const OPEN_COST = 700;
const EUR_PROFIT = 112;
const EUR_OPEN_COST = 393;

const summarizeIn = (currency?: UserCurrency) =>
    container
        .get(QUERY_BUS)
        .ask(new SummarizeTradesQuery({ accountId: ACCOUNT_ID, from: FROM, to: TO, timeZone: UTC, currency }));

const ledger = () =>
    savedLedger(container, [
        creditedOn({ purchaseId: 1, creditedAt: FROM, creditedCents: CREDITED_CENTS, purchaseCents: COST_CENTS }),
        openTrade(2, OPEN_COST),
    ]);

let container: Container;

describe("SummarizeTradesQueryHandler in a currency", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should show the profit and the open trades' money in the minor units of the asked currency", async () => {
        await ledger();

        const summary = await summarizeIn(UserCurrency.EUR);

        expect([summary.totalProfitCents, summary.openTradesCostCents]).toEqual([EUR_PROFIT, EUR_OPEN_COST]);
    });

    it("Should name the currency of the amounts", async () => {
        await ledger();

        const summary = await summarizeIn(UserCurrency.EUR);

        expect(summary.currency).toBe(UserCurrency.EUR);
    });

    it("Should name no currency when none is asked", async () => {
        await ledger();

        const summary = await summarizeIn();

        expect("currency" in summary).toBe(false);
    });
});
