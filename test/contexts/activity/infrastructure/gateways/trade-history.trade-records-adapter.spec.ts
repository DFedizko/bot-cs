import type { TradeStep, TradeStepsReader } from "@/contexts/trade-records";
import { TradeHistoryTradeRecordsAdapter } from "@/contexts/activity/infrastructure/gateways/trade-history.trade-records-adapter";
import { ACCOUNT_ID, ITEM_NAME } from "../../application/__builders__/entries.builder";

const step = (overrides: Partial<TradeStep>): TradeStep => ({
    key: "purchase:7:opened",
    step: "bought",
    at: 1,
    accountId: ACCOUNT_ID,
    marketHashName: ITEM_NAME,
    purchaseId: 7,
    depositId: null,
    priceCents: 1_000,
    profitCents: null,
    until: null,
    ...overrides,
});
const factsOf = (...steps: TradeStep[]) => {
    const reader: TradeStepsReader = { listLatest: async () => steps };
    return new TradeHistoryTradeRecordsAdapter(reader).listLatest(ACCOUNT_ID);
};

describe("TradeHistoryTradeRecordsAdapter", () => {
    it("Should tell a purchase with the key and item its live events have", async () => {
        const [fact] = await factsOf(step({}));

        expect(fact).toEqual({
            key: "purchase:7:opened",
            alsoKnownAs: undefined,
            entry: {
                kind: "bought",
                accountId: ACCOUNT_ID,
                at: 1,
                itemId: "purchase-7",
                itemName: ITEM_NAME,
                priceCents: 1_000,
                profitCents: null,
                until: null,
            },
        });
    });

    it("Should tell a dispute of a purchase apart from one of a sale", async () => {
        const facts = await factsOf(
            step({ step: "disputed" }),
            step({ step: "disputed", purchaseId: null, depositId: 9 }),
        );

        expect(facts.map(({ entry }) => entry)).toMatchObject([
            { kind: "purchase_disputed", itemId: "purchase-7" },
            { kind: "sale_disputed", itemId: "9" },
        ]);
    });
});
