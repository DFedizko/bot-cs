import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { itemWearsSchema } from "@/contexts/catalog/external/validation/list-catalog-item-wears.schema";

const MARKET_HASH_NAME = "AWP | Asiimov (Field-Tested)";

describe("itemWearsSchema", () => {
    it("Should read the market name", () => {
        const input = itemWearsSchema.parse({ marketHashName: MARKET_HASH_NAME });

        expect(input).toEqual({ marketHashName: MARKET_HASH_NAME });
    });

    it("Should trim the market name", () => {
        const input = itemWearsSchema.parse({ marketHashName: `  ${MARKET_HASH_NAME} ` });

        expect(input).toEqual({ marketHashName: MARKET_HASH_NAME });
    });

    it("Should accept a market name of the max length", () => {
        const result = itemWearsSchema.safeParse({
            marketHashName: "a".repeat(MarketHashName.MAX_LENGTH),
        });

        expect(result.success).toBe(true);
    });

    it.each([
        ["no market name", {}],
        ["a blank market name", { marketHashName: "   " }],
        ["a market name above the max length", { marketHashName: "a".repeat(MarketHashName.MAX_LENGTH + 1) }],
    ])("Should reject %s", (_case, query) => {
        const result = itemWearsSchema.safeParse(query);

        expect(result.success).toBe(false);
    });
});
