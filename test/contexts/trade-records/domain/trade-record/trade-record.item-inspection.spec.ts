import { itemInspection, notInspected } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import { fact, given, HISTORY, recordedBy, RECEIVED_AT } from "./__builders__/trade-record-history.builder";

const FACT_KEY = "inspected";
const OTHER_KEY = "inspected again";
const OFFER_ID = "9000000021";

describe("TradeRecord item inspection", () => {
    it("Should not know the pattern, the full float or the paint index until the item is inspected", () => {
        expect(given(HISTORY.tradeLocked()).toPrimitives()).toMatchObject(notInspected());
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
        "Should keep the rest of the trade, its rounded float included, whatever its status",
        (history) => {
            const record = given(history());
            const before = record.toPrimitives();

            record.inspectItem(fact(FACT_KEY), itemInspection({ paintIndex: null }));

            expect(record.toPrimitives()).toEqual({ ...before, ...itemInspection({ paintIndex: null }) });
        },
    );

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
