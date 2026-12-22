import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { savedLedger } from "../../application/__builders__/trade-ledger.builder";
import { creditedOn, openTrade } from "../../application/__builders__/dashboard-trades.builder";
import { askDashboard, dashboardPath, PERIOD } from "./__builders__/dashboard-api.builder";

const SUMMARY = "summary";
const CREDITED_AT = Date.parse("2026-12-10T12:00:00.000Z");
const CREDITED_CENTS = 1200;
const OPEN_COST = 700;
const EUR_OPEN_COST = 393;
const EUR = "EUR";

let container: Container;

describe("TradesSummaryHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer the summary of the account's trades in the period", async () => {
        await savedLedger(container, [
            creditedOn({ purchaseId: 1, creditedAt: CREDITED_AT, creditedCents: CREDITED_CENTS }),
            openTrade(2, OPEN_COST),
        ]);

        const { status, body } = await askDashboard(container, dashboardPath(SUMMARY, PERIOD));

        expect([status, body]).toEqual([
            HttpStatus.OK,
            expect.objectContaining({ creditedTrades: 1, openTradesCostCents: OPEN_COST }),
        ]);
    });

    it("Should answer the amounts in the asked currency and name it", async () => {
        await savedLedger(container, [openTrade(2, OPEN_COST)]);

        const { body } = await askDashboard(container, dashboardPath(SUMMARY, { ...PERIOD, currency: EUR }));

        expect(body).toMatchObject({ openTradesCostCents: EUR_OPEN_COST, currency: EUR });
    });

    it("Should answer bad request for a currency the bot doesn't show", async () => {
        const { status, body } = await askDashboard(container, dashboardPath(SUMMARY, { ...PERIOD, currency: "BRL" }));

        expect([status, body.fields]).toEqual([
            HttpStatus.BAD_REQUEST,
            [expect.objectContaining({ path: "currency" })],
        ]);
    });

    it("Should answer bad request for a period that starts after it ends", async () => {
        const { status, body } = await askDashboard(
            container,
            dashboardPath(SUMMARY, { ...PERIOD, from: "2026-12-16T00:00:00.000Z" }),
        );

        expect([status, body.fields]).toEqual([HttpStatus.BAD_REQUEST, [expect.objectContaining({ path: "from" })]]);
    });

    it("Should answer bad request for a period that ends in the future", async () => {
        const { status, body } = await askDashboard(
            container,
            dashboardPath(SUMMARY, { ...PERIOD, to: "2026-12-19T00:00:00.000Z" }),
        );

        expect([status, body.fields]).toEqual([HttpStatus.BAD_REQUEST, [expect.objectContaining({ path: "to" })]]);
    });

    it("Should answer bad request for a time zone that doesn't exist", async () => {
        const { status, body } = await askDashboard(
            container,
            dashboardPath(SUMMARY, { ...PERIOD, timeZone: "Mars/Olympus" }),
        );

        expect([status, body.fields]).toEqual([
            HttpStatus.BAD_REQUEST,
            [expect.objectContaining({ path: "timeZone" })],
        ]);
    });

    it("Should answer bad request for a date that is not an ISO instant", async () => {
        const { status } = await askDashboard(container, dashboardPath(SUMMARY, { ...PERIOD, from: "yesterday" }));

        expect(status).toBe(HttpStatus.BAD_REQUEST);
    });
});
