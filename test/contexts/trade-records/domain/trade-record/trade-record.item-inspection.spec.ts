import { itemInspection, notInspected } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import { fact, given, HISTORY, recordedBy, RECEIVED_AT, WEAR_FLOAT } from "./__builders__/trade-record-history.builder";

const FACT_KEY = "inspected";
const OTHER_KEY = "inspected again";
const OFFER_ID = "9000000021";

describe("TradeRecord item inspection", () => {
    it("Should not know the pattern or the paint index, only the rounded float, until the item is inspected", () => {
        expect(given(HISTORY.tradeLocked()).toPrimitives()).toMatchObject({ wearFloat: WEAR_FLOAT, ...notInspected() });
    });

    it("Should record what Steam shows about the item", () => {
        const record = given(HISTORY.tradeLocked());

        record.inspectItem(fact(FACT_KEY, RECEIVED_AT), itemInspection());

        expect(recordedBy(record)).toEqual([
            {
                name: "trade_record.item_inspected",
                payload: { factKey: FACT_KEY, ...itemInspection() },
                at: RECEIVED_AT,
            },
        ]);
    });

    it.each([HISTORY.tradeLocked, HISTORY.listed, HISTORY.credited])(
        "Should replace the rounded float with the exact one and keep the rest of the trade, whatever its status",
        (history) => {
            const record = given(history());
            const before = record.toPrimitives();

            record.inspectItem(fact(FACT_KEY), itemInspection({ paintIndex: null }));

            const inspected = { ...itemInspection({ paintIndex: null }), isInspected: true };
            expect(record.toPrimitives()).toEqual({ ...before, ...inspected });
        },
    );

    it("Should keep the rounded float when the inspection brings none", () => {
        const record = given(HISTORY.tradeLocked());

        record.inspectItem(fact(FACT_KEY), itemInspection({ wearFloat: null }));

        expect(record.toPrimitives()).toMatchObject(itemInspection({ wearFloat: WEAR_FLOAT }));
    });

    it("Should inspect the item only once, even when only its float was found", () => {
        const record = given(HISTORY.tradeLocked());
        record.inspectItem(fact(FACT_KEY), itemInspection({ patternNumber: null, paintIndex: null }));

        record.inspectItem(fact(OTHER_KEY), itemInspection());

        expect(recordedBy(record)).toHaveLength(1);
    });

    it.each([FACT_KEY, OTHER_KEY])("Should never change what an earlier inspection found: %s", (key) => {
        const record = given(HISTORY.tradeLocked());
        record.inspectItem(fact(FACT_KEY), itemInspection());

        record.inspectItem(fact(key), itemInspection({ patternNumber: 7 }));

        expect(recordedBy(record)).toHaveLength(1);
    });

    it("Should remember the Steam offer that brought the item", () => {
        const record = given(HISTORY.receiving());

        record.receive(fact("received", RECEIVED_AT), null, OFFER_ID);

        expect(record.toPrimitives().steamOfferId).toBe(OFFER_ID);
    });
});
