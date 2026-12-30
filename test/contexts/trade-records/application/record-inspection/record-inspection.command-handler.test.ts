import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { itemInspection } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import {
    RECORD_INSPECTION_HANDLER,
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORDS_PROJECTION_DAO,
    TRADE_RECORDS_REBUILDER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordInspectionCommand } from "@/contexts/trade-records/application/record-inspection/record-inspection.command";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import {
    PURCHASE_ID,
    RECEIVED_AT,
    WEAR_FLOAT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const recordInspection = (inspection = itemInspection()): Promise<void> =>
    container
        .get(RECORD_INSPECTION_HANDLER)
        .handle(new RecordInspectionCommand({ purchaseId: PURCHASE_ID, inspection, at: RECEIVED_AT }));
const factKeys = async () =>
    (await container.get(TRADE_RECORD_EVENTS_DAO).readAll())
        .filter(({ eventType }) => eventType === "trade_record.item_inspected")
        .map(({ factKey }) => factKey);

let container: Container;

describe("RecordInspectionCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should save the pattern, the exact float and the paint index of the trade", async () => {
        await saved(container, receivedRecord());

        await recordInspection();

        expect((await projectionOf(container))[0]).toMatchObject(itemInspection());
    });

    it("Should save the same inspection only once", async () => {
        await saved(container, receivedRecord());
        await recordInspection();

        await recordInspection();

        expect(await factKeys()).toEqual([`purchase:${PURCHASE_ID}:inspected`]);
    });

    it.each([
        { brings: "the exact float", inspection: itemInspection(), wearFloat: itemInspection().wearFloat },
        { brings: "no float", inspection: itemInspection({ wearFloat: null }), wearFloat: WEAR_FLOAT },
    ])("Should save the best float known when the inspection brings $brings", async ({ inspection, wearFloat }) => {
        await saved(container, receivedRecord());

        await recordInspection(inspection);

        expect((await projectionOf(container))[0].wearFloat).toBe(wearFloat);
    });

    it.each([
        { brings: "the exact float", inspection: itemInspection() },
        { brings: "no float", inspection: itemInspection({ wearFloat: null }) },
    ])("Should rebuild the same record when the inspection brought $brings", async ({ inspection }) => {
        await saved(container, receivedRecord());
        await recordInspection(inspection);
        const projected = await projectionOf(container);
        await container.get(TRADE_RECORDS_PROJECTION_DAO).replaceAll([]);

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(await projectionOf(container)).toEqual(projected);
    });

    it("Should refuse an inspection of a purchase it never recorded, to be retried later", async () => {
        await expect(recordInspection()).rejects.toThrow(TradeRecordNotFoundError);
    });
});
