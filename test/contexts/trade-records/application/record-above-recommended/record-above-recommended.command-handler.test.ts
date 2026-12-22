import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    ABOVE_RECOMMENDED_HANDLER,
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORDS_PROJECTION_DAO,
    TRADE_RECORDS_REBUILDER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordAboveRecommendedCommand } from "@/contexts/trade-records/application/record-above-recommended/record-above-recommended.command";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import { BOUGHT_AT, PURCHASE_ID } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { boughtRecord, receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const SIX_PERCENT_BELOW_BPS = -600;

const recordAboveRecommended = () =>
    new RecordAboveRecommendedCommand({
        purchaseId: PURCHASE_ID,
        aboveRecommendedBps: SIX_PERCENT_BELOW_BPS,
        at: BOUGHT_AT,
    });

let container: Container;

describe("RecordAboveRecommendedCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should project nothing while CSGOEmpire has reported no percentage", async () => {
        await saved(container, boughtRecord());

        const [row] = await projectionOf(container);

        expect(row.purchaseAboveRecommendedBps).toBeNull();
    });

    it("Should project the percentage CSGOEmpire reported for the purchase", async () => {
        await saved(container, receivedRecord());

        await container.get(ABOVE_RECOMMENDED_HANDLER).handle(recordAboveRecommended());

        const [row] = await projectionOf(container);
        expect(row.purchaseAboveRecommendedBps).toBe(SIX_PERCENT_BELOW_BPS);
    });

    it("Should date the percentage at the purchase, under the purchase's fact key", async () => {
        await saved(container, receivedRecord());

        await container.get(ABOVE_RECOMMENDED_HANDLER).handle(recordAboveRecommended());

        const recorded = (await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).at(-1);
        expect(recorded).toMatchObject({
            eventType: "trade_record.above_recommended_reported",
            factKey: `purchase:${PURCHASE_ID}:above_recommended`,
            occurredAt: BOUGHT_AT,
        });
    });

    it("Should rebuild the projected percentage from the events alone", async () => {
        await saved(container, receivedRecord());
        await container.get(ABOVE_RECOMMENDED_HANDLER).handle(recordAboveRecommended());
        await container.get(TRADE_RECORDS_PROJECTION_DAO).replaceAll([]);

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        const [row] = await projectionOf(container);
        expect(row.purchaseAboveRecommendedBps).toBe(SIX_PERCENT_BELOW_BPS);
    });

    it("Should refuse a purchase it never recorded, to be retried later", async () => {
        await expect(container.get(ABOVE_RECOMMENDED_HANDLER).handle(recordAboveRecommended())).rejects.toThrow(
            TradeRecordNotFoundError,
        );
    });
});
