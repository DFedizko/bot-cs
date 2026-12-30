import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { TRADE_RECORD_EVENT_MAPPER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { REFERENCE_CENTS } from "../../../domain/trade-record/__builders__/trade-record-history.builder";
import { version1Events } from "../__mocks__/version-1-events.mock";

const payloadsByType = () => {
    const mapper = container.get(TRADE_RECORD_EVENT_MAPPER);
    const events = version1Events().map((row) => mapper.toEvent(row));
    return Object.fromEntries(events.map((event) => [event.name, event.payload as Record<string, unknown>]));
};

let container: Container;

describe("Trade record events stored as version 1", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should read the recommended price of an opened trade as its reference price when bought", () => {
        const { "trade_record.opened": opened } = payloadsByType();

        expect(opened.purchaseReferenceCents).toBe(REFERENCE_CENTS);
        expect(opened).not.toHaveProperty("recommendedCents");
    });

    it.each([
        ["trade_record.listed", "listedReferenceCents"],
        ["trade_record.relisted", "listedReferenceCents"],
        ["trade_record.sold", "saleReferenceCents"],
    ])("Should read %s, stored before its reference price existed, with the price unknown", (type, field) => {
        const { [type]: payload } = payloadsByType();

        expect(payload[field]).toBeNull();
    });

    it("Should read a receipt stored before its Steam offer was kept with the offer unknown", () => {
        const { "trade_record.received": received } = payloadsByType();

        expect(received.steamOfferId).toBeNull();
    });
});
