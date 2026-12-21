import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { BucketSize } from "@/contexts/trade-records/application/time-bucket";
import { askDashboard, dashboardPath, PERIOD } from "./__builders__/dashboard-api.builder";

const PROFIT_OVER_TIME = "profit-over-time";
const DAYS_FROM_THE_1ST_TO_THE_15TH = 15;
const EUR = "EUR";

let container: Container;

describe("ProfitOverTimeHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer one bucket per day of the period with its bucket size", async () => {
        const { status, body } = await askDashboard(container, dashboardPath(PROFIT_OVER_TIME, PERIOD));

        expect([status, body.bucketSize, (body.buckets as unknown[]).length]).toEqual([
            HttpStatus.OK,
            BucketSize.DAY,
            DAYS_FROM_THE_1ST_TO_THE_15TH,
        ]);
    });

    it("Should name the currency it was asked to chart the profit in", async () => {
        const { body } = await askDashboard(container, dashboardPath(PROFIT_OVER_TIME, { ...PERIOD, currency: EUR }));

        expect(body.currency).toBe(EUR);
    });

    it("Should answer bad request without a time zone", async () => {
        const { status } = await askDashboard(
            container,
            dashboardPath(PROFIT_OVER_TIME, { from: PERIOD.from, to: PERIOD.to }),
        );

        expect(status).toBe(HttpStatus.BAD_REQUEST);
    });
});
