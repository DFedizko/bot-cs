import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { TradeStep } from "@/contexts/trade-records";
import { TRADE_STEPS_READER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TRADE_HISTORY } from "@/contexts/activity/external/di/activity.identifiers";
import { appliedSticker } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { details } from "../../application/__builders__/details.builder";
import { ACCOUNT_ID, ITEM_NAME, OPENING_PRICE } from "../../application/__builders__/commands.builder";

const PURCHASE_ID = 7001;
const DEPOSIT_ID = 9002;
const FLOAT = 0.2531;
const FADE = 97.5;
const CROWN = { ...appliedSticker(), wear: 0.12 };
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
    wearFloat: FLOAT,
    fadePercentage: FADE,
    bluePercentage: null,
    stickers: [CROWN],
};
const SALE: TradeStep = { ...PURCHASE, purchaseId: null, depositId: DEPOSIT_ID };

let container: Container;

const stepsOf = async (...steps: TradeStep[]) => {
    jest.spyOn(container.get(TRADE_STEPS_READER), "listLatest").mockResolvedValue(steps);
    return container.get(TRADE_HISTORY).listLatest(ACCOUNT_ID);
};

describe("TradeHistoryTradeRecordsAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell a purchase as the item its live events name", async () => {
        const past = await stepsOf(PURCHASE);

        expect(past).toEqual([
            {
                factKey: PURCHASE.key,
                step: "bought",
                at: START_OF_TEST_MS,
                itemId: `purchase-${PURCHASE_ID}`,
                itemName: ITEM_NAME,
                priceCents: OPENING_PRICE,
                profitCents: null,
                until: null,
                details: details({
                    wearFloat: FLOAT,
                    fadePercentage: FADE,
                    stickers: [{ name: CROWN.name, imageUrl: null, wear: CROWN.wear }],
                }),
            },
        ]);
    });

    it("Should tell a dispute of a purchase apart from one of a sale", async () => {
        const past = await stepsOf({ ...PURCHASE, step: "disputed" }, { ...SALE, step: "disputed" });

        expect(past).toMatchObject([
            { step: "purchase_disputed" },
            { step: "sale_disputed", itemId: String(DEPOSIT_ID) },
        ]);
    });
});
