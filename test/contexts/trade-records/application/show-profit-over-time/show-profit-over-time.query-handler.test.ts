import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { ShowProfitOverTimeQuery } from "@/contexts/trade-records/application/show-profit-over-time/show-profit-over-time.query";
import { BucketSize } from "@/contexts/trade-records/application/time-bucket";
import { ACCOUNT_ID, PURCHASE_CENTS } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { savedLedger } from "../__builders__/trade-ledger.builder";
import { creditedOn } from "../__builders__/dashboard-trades.builder";

const UTC = "UTC";
const FROM = Date.parse("2026-12-08T00:00:00.000Z");
const TO = Date.parse("2026-12-11T23:00:00.000Z");
const CREDITED_AT = Date.parse("2026-12-10T12:00:00.000Z");
const CREDITED_CENTS = 1250;

let container: Container;

describe("ShowProfitOverTimeQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should chart the realized profit per bucket of the period, empty buckets as zero", async () => {
        await savedLedger(container, [
            creditedOn({ purchaseId: 1, creditedAt: CREDITED_AT, creditedCents: CREDITED_CENTS }),
        ]);

        const chart = await container
            .get(QUERY_BUS)
            .ask(new ShowProfitOverTimeQuery({ accountId: ACCOUNT_ID, from: FROM, to: TO, timeZone: UTC }));

        expect(chart).toEqual({
            bucketSize: BucketSize.DAY,
            timeZone: UTC,
            buckets: [
                { bucket: "2026-12-08", profitCents: 0 },
                { bucket: "2026-12-09", profitCents: 0 },
                { bucket: "2026-12-10", profitCents: CREDITED_CENTS - PURCHASE_CENTS },
                { bucket: "2026-12-11", profitCents: 0 },
            ],
        });
    });
});
