import { describe, expect, it } from "bun:test";
import { createMockTradeRecord } from "@/shared/adapters/mock-bot-api/create-mock-trade-record";
import { listMockTradeRecords } from "@/shared/adapters/mock-bot-api/list-mock-trade-records";
import { toMockMinorUnits } from "@/shared/adapters/mock-bot-api/to-mock-minor-units";

const LISTED_REFERENCE_CENTS = 9900;
const SALE_REFERENCE_CENTS = 10200;
const RECORD = createMockTradeRecord({
    id: "019ae0f4-0001-7000-8000-000000000001",
    marketHashName: "AWP | Asiimov (Field-Tested)",
    listedReferenceCents: LISTED_REFERENCE_CENTS,
    saleReferenceCents: SALE_REFERENCE_CENTS,
});

describe("listMockTradeRecords", () => {
    it("Should show the reference prices of the listing and the sale in the asked currency", () => {
        const { items } = listMockTradeRecords([RECORD], {}, "EUR");

        expect(items[0]).toMatchObject({
            listedReferenceCents: toMockMinorUnits(LISTED_REFERENCE_CENTS, "EUR"),
            saleReferenceCents: toMockMinorUnits(SALE_REFERENCE_CENTS, "EUR"),
        });
    });
});
