import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { TradeStep } from "@/contexts/trade-records";
import { TRADE_STEPS_READER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TRADE_HISTORY } from "@/contexts/activity/external/di/activity.identifiers";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { ACCOUNT_ID, ITEM_NAME, OPENING_PRICE } from "../../application/__builders__/entries.builder";

const PURCHASE_ID = 7001;
const DEPOSIT_ID = 9002;
const PURCHASE: TradeStep = {
    key: `purchase:${PURCHASE_ID}:opened`,
    step: "bought",
    at: START_OF_TEST_MS,
    accountId: ACCOUNT_ID,
    marketHashName: ITEM_NAME,
    purchaseId: PURCHASE_ID,
    depositId: null,
    priceCents: OPENING_PRICE,
    profitCents: null,
    until: null,
};
const SALE: TradeStep = { ...PURCHASE, purchaseId: null, depositId: DEPOSIT_ID };

let container: Container;

const entriesOf = async (...steps: TradeStep[]) => {
    jest.spyOn(container.get(TRADE_STEPS_READER), "listLatest").mockResolvedValue(steps);
    const facts = await container.get(TRADE_HISTORY).listLatest(ACCOUNT_ID);
    return facts.map(({ entry }) => entry);
};

describe("TradeHistoryTradeRecordsAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell a purchase as the item its live events name", async () => {
        const entries = await entriesOf(PURCHASE);

        expect(entries).toEqual([
            {
                kind: "bought",
                accountId: ACCOUNT_ID,
                at: START_OF_TEST_MS,
                itemId: `purchase-${PURCHASE_ID}`,
                itemName: ITEM_NAME,
                priceCents: OPENING_PRICE,
                profitCents: null,
                until: null,
            },
        ]);
    });

    it("Should tell a dispute of a purchase apart from one of a sale", async () => {
        const entries = await entriesOf({ ...PURCHASE, step: "disputed" }, { ...SALE, step: "disputed" });

        expect(entries).toMatchObject([
            { kind: "purchase_disputed" },
            { kind: "sale_disputed", itemId: String(DEPOSIT_ID) },
        ]);
    });
});
