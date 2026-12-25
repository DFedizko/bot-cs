import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { ACCOUNT_REPOSITORY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ForecastGap } from "@/contexts/trade-records/domain/trade-metrics/capital-forecast";
import { ACCOUNT_ID } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { savedLedger } from "../../application/__builders__/trade-ledger.builder";
import { creditedOn } from "../../application/__builders__/dashboard-trades.builder";
import { askDashboard, dashboardPath, PERIOD } from "./__builders__/dashboard-api.builder";

const CAPITAL_FORECAST = "capital-forecast";
const BALANCE_CENTS = 100_000;
const CREDITED_AT = Date.parse("2026-12-10T12:00:00.000Z");
const CREDITED_CENTS = 1200;
const SIX_MONTHS = 6;
const EUR = "EUR";
const EUR_BALANCE_CENTS = 56_176;

const withAccount = () =>
    container
        .get(ACCOUNT_REPOSITORY)
        .save(Account.sync({ id: ACCOUNT_ID, name: "Sample main", totalAmount: BALANCE_CENTS }));

let container: Container;

describe("CapitalForecastHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer one bar per month asked for", async () => {
        await withAccount();
        await savedLedger(container, [
            creditedOn({ purchaseId: 1, creditedAt: CREDITED_AT, creditedCents: CREDITED_CENTS }),
        ]);

        const { status, body } = await askDashboard(
            container,
            dashboardPath(CAPITAL_FORECAST, { ...PERIOD, months: String(SIX_MONTHS) }),
        );

        expect([status, (body.bars as unknown[]).length]).toEqual([HttpStatus.OK, SIX_MONTHS]);
    });

    it("Should answer the starting capital and why there is no forecast without a credited trade", async () => {
        await withAccount();

        const { body } = await askDashboard(container, dashboardPath(CAPITAL_FORECAST, PERIOD));

        expect(body).toMatchObject({
            startingCapitalCents: BALANCE_CENTS,
            bars: [],
            gap: ForecastGap.NO_CREDITED_TRADE_WITH_COST,
        });
    });

    it("Should answer the starting capital in the asked currency and name it", async () => {
        await withAccount();

        const { body } = await askDashboard(container, dashboardPath(CAPITAL_FORECAST, { ...PERIOD, currency: EUR }));

        expect(body).toMatchObject({ startingCapitalCents: EUR_BALANCE_CENTS, currency: EUR });
    });

    it("Should answer bad request for a number of months it doesn't offer", async () => {
        const { status } = await askDashboard(container, dashboardPath(CAPITAL_FORECAST, { ...PERIOD, months: "5" }));

        expect(status).toBe(HttpStatus.BAD_REQUEST);
    });

    it("Should answer not found for an account whose balance bidding doesn't know", async () => {
        const { status, body } = await askDashboard(container, dashboardPath(CAPITAL_FORECAST, PERIOD));

        expect([status, body.code]).toEqual([HttpStatus.NOT_FOUND, "ACCOUNT_BALANCE_UNKNOWN"]);
    });
});
