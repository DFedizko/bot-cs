import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK, QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { ACCOUNT_REPOSITORY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ForecastCapitalQuery } from "@/contexts/trade-records/application/forecast-capital/forecast-capital.query";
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
const OPEN_PURCHASE_ID = 2;

const withPendingWithdrawal = () =>
    container.get(ACCOUNT_REPOSITORY).save(
        Account.sync({
            id: ACCOUNT_ID,
            name: "Sample main",
            totalAmount: BALANCE_CENTS + OPEN_COST,
            reservations: { [OPEN_PURCHASE_ID]: OPEN_COST },
        }),
    );

const ledger = () =>
    savedLedger(container, [
        creditedOn({
            purchaseId: 1,
            creditedAt: CREDITED_AT,
            creditedCents: ONE_PERCENT_DAILY_FOR_2_DAYS,
            purchaseCents: COST_CENTS,
            boughtAt: CREDITED_AT - 2 * DAY_MS,
        }),
        openTrade(OPEN_PURCHASE_ID, OPEN_COST),
    ]);

const forecastIn = (currency?: UserCurrency) =>
    container.get(QUERY_BUS).ask(
        new ForecastCapitalQuery({
            accountId: ACCOUNT_ID,
            from: FROM,
            to: NOW,
            timeZone: UTC,
            months: THREE_MONTHS,
            currency,
        }),
    );

let container: Container;

describe("ForecastCapitalQueryHandler in a currency", () => {
    beforeEach(async () => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(NOW));
        await withPendingWithdrawal();
        await ledger();
    });

    it("Should show the capital and every bar in the minor units of the asked currency, keeping the rates", async () => {
        const capital = await forecastIn(UserCurrency.EUR);

        expect(capital).toEqual({
            freeBalanceCents: 56_176,
            openTradesCostCents: 2_809,
            startingCapitalCents: 58_984,
            dailyReturnPpm: 10_000,
            monthlyGrowthPpm: 353_449,
            bars: [
                { month: "2027-01", monthsAhead: 1, capitalCents: 79_832, profitCents: 20_848 },
                { month: "2027-02", monthsAhead: 2, capitalCents: 108_049, profitCents: 49_064 },
                { month: "2027-03", monthsAhead: 3, capitalCents: 146_239, profitCents: 87_254 },
            ],
            gap: null,
            currency: UserCurrency.EUR,
        });
    });

    it("Should name no currency when none is asked", async () => {
        const capital = await forecastIn();

        expect("currency" in capital).toBe(false);
    });
});
