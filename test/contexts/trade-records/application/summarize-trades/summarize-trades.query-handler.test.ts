import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { SummarizeTradesQuery } from "@/contexts/trade-records/application/summarize-trades/summarize-trades.query";
import { ACCOUNT_ID, BOUGHT_AT } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { savedLedger } from "../__builders__/trade-ledger.builder";
import { creditedOn, creditedWithoutCost, openTrade, openWithoutCost } from "../__builders__/dashboard-trades.builder";

const UTC = "UTC";
const FROM = Date.parse("2026-12-10T12:00:00.000Z");
const TO = Date.parse("2026-12-12T12:00:00.000Z");
const SMALL_COST = 1000;
const BIG_COST = 3000;
const SMALL_CREDIT = 1200;
const OPEN_COST = 700;

const summarize = () =>
    container
        .get(QUERY_BUS)
        .ask(new SummarizeTradesQuery({ accountId: ACCOUNT_ID, from: FROM, to: TO, timeZone: UTC }));

let container: Container;

describe("SummarizeTradesQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should summarize the credited trades of the period and the money held by the open trades", async () => {
        await savedLedger(container, [
            creditedOn({ purchaseId: 1, creditedAt: FROM, creditedCents: SMALL_CREDIT, purchaseCents: SMALL_COST }),
            creditedOn({ purchaseId: 2, creditedAt: TO, creditedCents: BIG_COST, purchaseCents: BIG_COST }),
            creditedWithoutCost({ purchaseId: 3, creditedAt: TO, creditedCents: SMALL_CREDIT }),
            openTrade(4, OPEN_COST),
            openWithoutCost(5),
        ]);

        const summary = await summarize();

        expect(summary).toEqual({
            creditedTrades: 3,
            tradesWithoutCost: 1,
            totalProfitCents: SMALL_CREDIT - SMALL_COST,
            averageReturnBps: 500,
            averageCycleTimeMs: Math.round(
                (SMALL_COST * (FROM - BOUGHT_AT) + BIG_COST * (TO - BOUGHT_AT)) / (SMALL_COST + BIG_COST),
            ),
            averageDailyReturnPpm: expect.any(Number),
            openTradesCostCents: OPEN_COST,
            openTradesWithoutCost: 1,
        });
    });

    it("Should give an empty summary for an account without trades", async () => {
        const summary = await summarize();

        expect(summary).toEqual({
            creditedTrades: 0,
            tradesWithoutCost: 0,
            totalProfitCents: 0,
            averageReturnBps: null,
            averageCycleTimeMs: null,
            averageDailyReturnPpm: null,
            openTradesCostCents: 0,
            openTradesWithoutCost: 0,
        });
    });
});
