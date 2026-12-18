import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK, QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { ACCOUNT_REPOSITORY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import {
    ForecastCapitalQuery,
    type ForecastMonths,
} from "@/contexts/trade-records/application/forecast-capital/forecast-capital.query";
import { AccountBalanceUnknownError } from "@/contexts/trade-records/application/forecast-capital/account-balance-unknown.error";
import { ForecastGap } from "@/contexts/trade-records/domain/trade-metrics/capital-forecast";
import { ACCOUNT_ID } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { savedLedger } from "../__builders__/trade-ledger.builder";
import { creditedOn, openTrade } from "../__builders__/dashboard-trades.builder";

const DAY_MS = 86_400_000;
const UTC = "UTC";
const NOW = Date.parse("2026-12-18T12:00:00.000Z");
const FROM = Date.parse("2026-12-01T00:00:00.000Z");
const CREDITED_AT = Date.parse("2026-12-10T12:00:00.000Z");
const BALANCE_CENTS = 100_000;
const OPEN_COST = 5_000;
const COST_CENTS = 10_000;
const ONE_PERCENT_DAILY_FOR_2_DAYS = 10_201;
const THREE_MONTHS = 3;
const DEFAULT_MONTHS = 12;

const OPEN_PURCHASE_ID = 2;

const withAccount = () =>
    container
        .get(ACCOUNT_REPOSITORY)
        .save(Account.sync({ id: ACCOUNT_ID, name: "Empire main", totalAmount: BALANCE_CENTS }));

const withPendingWithdrawal = () =>
    container.get(ACCOUNT_REPOSITORY).save(
        Account.sync({
            id: ACCOUNT_ID,
            name: "Empire main",
            totalAmount: BALANCE_CENTS + OPEN_COST,
            reservations: { [OPEN_PURCHASE_ID]: OPEN_COST },
        }),
    );

const forecast = (months?: ForecastMonths) =>
    container
        .get(QUERY_BUS)
        .ask(new ForecastCapitalQuery({ accountId: ACCOUNT_ID, from: FROM, to: NOW, timeZone: UTC, months }));

let container: Container;

describe("ForecastCapitalQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(NOW));
    });

    it("Should forecast the free balance plus the open trades, month by month, from the period's daily return", async () => {
        await withPendingWithdrawal();
        await savedLedger(container, [
            creditedOn({
                purchaseId: 1,
                creditedAt: CREDITED_AT,
                creditedCents: ONE_PERCENT_DAILY_FOR_2_DAYS,
                purchaseCents: COST_CENTS,
                boughtAt: CREDITED_AT - 2 * DAY_MS,
            }),
            openTrade(OPEN_PURCHASE_ID, OPEN_COST),
        ]);

        const capital = await forecast(THREE_MONTHS);

        expect(capital).toEqual({
            freeBalanceCents: BALANCE_CENTS,
            openTradesCostCents: OPEN_COST,
            startingCapitalCents: 105_000,
            dailyReturnPpm: 10_000,
            monthlyGrowthPpm: 353_449,
            bars: [
                { month: "2027-01", monthsAhead: 1, capitalCents: 142_112, profitCents: 37_112 },
                { month: "2027-02", monthsAhead: 2, capitalCents: 192_341, profitCents: 87_341 },
                { month: "2027-03", monthsAhead: 3, capitalCents: 260_324, profitCents: 155_324 },
            ],
            gap: null,
        });
    });

    it("Should forecast 12 months when no number of months is asked for", async () => {
        await withAccount();
        await savedLedger(container, [
            creditedOn({ purchaseId: 1, creditedAt: CREDITED_AT, creditedCents: ONE_PERCENT_DAILY_FOR_2_DAYS }),
        ]);

        const capital = await forecast();

        expect(capital.bars).toHaveLength(DEFAULT_MONTHS);
    });

    it("Should keep the starting capital and say why it can't forecast without a credited trade", async () => {
        await withAccount();

        const capital = await forecast();

        expect([capital.startingCapitalCents, capital.bars, capital.gap]).toEqual([
            BALANCE_CENTS,
            [],
            ForecastGap.NO_CREDITED_TRADE_WITH_COST,
        ]);
    });

    it("Should refuse an account whose balance bidding doesn't know", async () => {
        const capital = forecast();

        await expect(capital).rejects.toThrow(AccountBalanceUnknownError);
    });
});
