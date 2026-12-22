import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { InvalidTradeRecordTransitionError } from "@/contexts/trade-records/domain/trade-record/errors/invalid-trade-record-transition.error";
import { Fact } from "@/packages/building-blocks/fact";
import { BOUGHT_AT } from "./__builders__/trade-record-history.builder";
import { boughtRecord, listedRecord, receivedRecord } from "./__builders__/trade-record.builder";

const REVERSED_AT = BOUGHT_AT + 3_600_000;
const reversal = () => Fact.of({ key: "purchase:1:reversed", at: REVERSED_AT });

describe("TradeRecord purchase reversal", () => {
    it.each([
        ["bought", boughtRecord],
        ["received", receivedRecord],
    ])("Should end a %s item whose purchase was reversed", (_status: string, given: () => TradeRecord) => {
        const record = given();

        record.reversePurchase(reversal());

        expect(record.getStatus()).toBe(TradeRecordStatus.REVERSED);
    });

    it("Should record the same reversal only once", () => {
        const record = receivedRecord();
        record.reversePurchase(reversal());
        const { version } = record.toPrimitives();

        record.reversePurchase(reversal());

        expect(record.toPrimitives().version).toBe(version);
    });

    it("Should refuse to reverse the purchase of an item already listed", () => {
        const record = listedRecord();

        expect(() => record.reversePurchase(reversal())).toThrow(InvalidTradeRecordTransitionError);
    });

    it("Should still refuse a sale's reversal while the item was never sold", () => {
        const record = receivedRecord();

        expect(() => record.reverse(reversal())).toThrow(InvalidTradeRecordTransitionError);
    });
});
