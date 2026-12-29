import {
    appliedCharm,
    appliedSticker,
    fullItemDetails,
    itemDetails,
} from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { BOUGHT_AT, fact, given, HISTORY, recordedBy } from "./__builders__/trade-record-history.builder";

const FACT_KEY = "described";
const NO_FADE = 0;
const SINGLE_DETAILS = [
    itemDetails({ fadePercentage: 97.5 }),
    itemDetails({ fadePercentage: NO_FADE }),
    itemDetails({ bluePercentage: 62.4 }),
    itemDetails({ stickers: [appliedSticker()] }),
    itemDetails({ charms: [appliedCharm()] }),
    itemDetails({ phase: DopplerPhase.RUBY }),
];
const PLAIN_ITEMS = [itemDetails(), itemDetails({ stickers: [], charms: [] })];

describe("TradeRecord item details", () => {
    it("Should not know them until the item is described", () => {
        expect(given(HISTORY.tradeLocked()).toPrimitives()).toMatchObject(itemDetails());
    });

    it("Should record what makes the item special", () => {
        const record = given(HISTORY.bought());

        record.describeItem(fact(FACT_KEY, BOUGHT_AT), fullItemDetails());

        expect(recordedBy(record)).toEqual([
            {
                name: "trade_record.item_described",
                payload: { factKey: FACT_KEY, ...fullItemDetails() },
                at: BOUGHT_AT,
            },
        ]);
    });

    it.each([HISTORY.bought, HISTORY.tradeLocked, HISTORY.credited])(
        "Should keep the rest of the trade, whatever its status",
        (history) => {
            const record = given(history());
            const before = record.toPrimitives();

            record.describeItem(fact(FACT_KEY), fullItemDetails());

            expect(record.toPrimitives()).toEqual({ ...before, ...fullItemDetails() });
        },
    );

    it.each(SINGLE_DETAILS)("Should describe an item with a single detail: %j", (details) => {
        const record = given(HISTORY.bought());

        record.describeItem(fact(FACT_KEY), details);

        expect(record.toPrimitives()).toMatchObject(details);
    });

    it.each(PLAIN_ITEMS)("Should record nothing for an item without details: %j", (details) => {
        const record = given(HISTORY.bought());

        record.describeItem(fact(FACT_KEY), details);

        expect(recordedBy(record)).toEqual([]);
    });

    it("Should describe the item only once", () => {
        const record = given(HISTORY.bought());
        record.describeItem(fact(FACT_KEY), fullItemDetails());

        record.describeItem(fact(FACT_KEY), fullItemDetails());

        expect(recordedBy(record)).toHaveLength(1);
    });
});
