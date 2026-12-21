import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { TRADES_PERFORMANCE_DAO } from "@/contexts/trade-records/external/di/trade-records-dashboard.identifiers";
import { ACCOUNT_ID, BOUGHT_AT } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { savedLedger } from "../../application/__builders__/trade-ledger.builder";
import {
    cancelledTrade,
    creditedOn,
    creditedWithoutCost,
    openTrade,
    openWithoutCost,
} from "../../application/__builders__/dashboard-trades.builder";

const OTHER_ACCOUNT_ID = 404;
const FROM = Date.parse("2026-12-10T12:00:00.000Z");
const TO = Date.parse("2026-12-12T12:00:00.000Z");
const AFTER = Date.parse("2026-12-20T12:00:00.000Z");
const COST_CENTS = 1000;
const CREDITED_CENTS = 1200;
const OPEN_COSTS = [700, 300];

const listCredited = () => container.get(TRADES_PERFORMANCE_DAO).listCredited(ACCOUNT_ID, { from: FROM, to: TO });

let container: Container;

describe("TradesPerformanceDaoDrizzle", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("Listing the credited trades of a period", () => {
        it("Should read the cost, profit, cycle time and credit date of each trade", async () => {
            await savedLedger(container, [
                creditedOn({
                    purchaseId: 1,
                    creditedAt: FROM,
                    creditedCents: CREDITED_CENTS,
                    purchaseCents: COST_CENTS,
                }),
            ]);

            const trades = await listCredited();

            expect(trades).toEqual([
                {
                    costCents: COST_CENTS,
                    profitCents: CREDITED_CENTS - COST_CENTS,
                    cycleTimeMs: FROM - BOUGHT_AT,
                    creditedAt: FROM,
                },
            ]);
        });

        it("Should keep only the account's trades credited within the period, both ends included", async () => {
            await savedLedger(container, [
                creditedOn({ purchaseId: 1, creditedAt: FROM, creditedCents: CREDITED_CENTS }),
                creditedOn({ purchaseId: 2, creditedAt: TO, creditedCents: CREDITED_CENTS }),
                creditedOn({ purchaseId: 3, creditedAt: AFTER, creditedCents: CREDITED_CENTS }),
                creditedOn({
                    purchaseId: 4,
                    creditedAt: FROM,
                    creditedCents: CREDITED_CENTS,
                    accountId: OTHER_ACCOUNT_ID,
                }),
                openTrade(5, COST_CENTS),
            ]);

            const trades = await listCredited();

            expect(trades.map(({ creditedAt }) => creditedAt)).toEqual([FROM, TO]);
        });

        it("Should read a trade without a known cost with no cost and no profit", async () => {
            await savedLedger(container, [
                creditedWithoutCost({ purchaseId: 1, creditedAt: FROM, creditedCents: CREDITED_CENTS }),
            ]);

            const trades = await listCredited();

            expect(trades).toEqual([expect.objectContaining({ costCents: null, profitCents: null })]);
        });
    });

    describe("Summing the open trades", () => {
        it("Should add up the cost of the trades neither credited nor in a side exit", async () => {
            await savedLedger(container, [
                openTrade(1, OPEN_COSTS[0]),
                openTrade(2, OPEN_COSTS[1]),
                creditedOn({ purchaseId: 3, creditedAt: FROM, creditedCents: CREDITED_CENTS }),
                cancelledTrade(4, COST_CENTS),
                openTrade(5, COST_CENTS, OTHER_ACCOUNT_ID),
            ]);

            const open = await container.get(TRADES_PERFORMANCE_DAO).sumOpenTrades(ACCOUNT_ID);

            expect(open).toEqual({ costCents: 1000, withoutCost: 0 });
        });

        it("Should count the open trades whose cost is unknown", async () => {
            await savedLedger(container, [openTrade(1, COST_CENTS), openWithoutCost(2)]);

            const open = await container.get(TRADES_PERFORMANCE_DAO).sumOpenTrades(ACCOUNT_ID);

            expect(open).toEqual({ costCents: COST_CENTS, withoutCost: 1 });
        });

        it("Should give zero for an account without open trades", async () => {
            const open = await container.get(TRADES_PERFORMANCE_DAO).sumOpenTrades(ACCOUNT_ID);

            expect(open).toEqual({ costCents: 0, withoutCost: 0 });
        });
    });
});
