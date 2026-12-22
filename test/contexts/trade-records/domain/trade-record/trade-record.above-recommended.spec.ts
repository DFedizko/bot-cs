import { FractionalBasisPointsError } from "@/contexts/trade-records/domain/trade-record/errors/fractional-basis-points.error";
import { BOUGHT_AT, fact, given, HISTORY, recordedBy } from "./__builders__/trade-record-history.builder";

const SIX_PERCENT_BELOW_BPS = -600;
const PERCENT_NOT_BPS = -3.73;
const FACT_KEY = "above_recommended";

describe("TradeRecord above recommended at purchase", () => {
    it("Should not know it until CSGOEmpire reports it", () => {
        expect(given(HISTORY.tradeLocked()).toPrimitives().aboveRecommendedBps).toBeNull();
    });

    it("Should record how far below the recommended price the item was bought", () => {
        const record = given(HISTORY.tradeLocked());

        record.reportAboveRecommended(fact(FACT_KEY, BOUGHT_AT), SIX_PERCENT_BELOW_BPS);

        expect(recordedBy(record)).toEqual([
            {
                name: "trade_record.above_recommended_reported",
                payload: { factKey: FACT_KEY, aboveRecommendedBps: SIX_PERCENT_BELOW_BPS },
                at: BOUGHT_AT,
            },
        ]);
    });

    it.each([HISTORY.bought, HISTORY.tradeLocked, HISTORY.credited])(
        "Should keep the status of the trade, whatever it is",
        (history) => {
            const record = given(history());
            const before = record.toPrimitives();

            record.reportAboveRecommended(fact(FACT_KEY), SIX_PERCENT_BELOW_BPS);

            expect(record.toPrimitives()).toEqual({ ...before, aboveRecommendedBps: SIX_PERCENT_BELOW_BPS });
        },
    );

    it("Should record the same report only once", () => {
        const record = given(HISTORY.tradeLocked());
        record.reportAboveRecommended(fact(FACT_KEY), SIX_PERCENT_BELOW_BPS);

        record.reportAboveRecommended(fact(FACT_KEY), SIX_PERCENT_BELOW_BPS);

        expect(recordedBy(record)).toHaveLength(1);
    });

    it("Should refuse a percentage that isn't in whole basis points", () => {
        const record = given(HISTORY.tradeLocked());

        expect(() => record.reportAboveRecommended(fact(FACT_KEY), PERCENT_NOT_BPS)).toThrow(
            FractionalBasisPointsError,
        );
    });
});
