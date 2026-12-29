import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { announce, toldEntries } from "../__builders__/activity.builder";
import { ACCOUNT_ID, ITEM_NAME, LATER, OPENING_PRICE, RECOMMENDED_PRICE } from "../__builders__/commands.builder";

const DEPOSIT_ID = 9002;
const DEPOSIT = { accountId: ACCOUNT_ID, depositId: DEPOSIT_ID, reportedAt: START_OF_TEST_MS };
const SOLD = new ItemSoldEvent({
    ...DEPOSIT,
    assetId: "asset-1",
    appId: 730,
    marketHashName: ITEM_NAME,
    buyerSteamId: "a-buyer",
    tradeUrl: "a-trade-url",
    deadline: "2026-12-28T12:00:00.000Z",
    coinValue: OPENING_PRICE,
    recommendedCents: RECOMMENDED_PRICE,
});

let container: Container;

describe("Sale listeners", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell a sale and nothing about its buyer", async () => {
        await announce(container, SOLD);

        expect(toldEntries(container)).toEqual([
            {
                kind: "buyer_found",
                accountId: ACCOUNT_ID,
                itemId: String(DEPOSIT_ID),
                itemName: ITEM_NAME,
                at: START_OF_TEST_MS,
                priceCents: OPENING_PRICE,
                profitCents: null,
                until: null,
            },
        ]);
    });

    it("Should tell until when the coins are held", async () => {
        await announce(container, new DepositReversibleEvent({ ...DEPOSIT, reversalWindowEndsAt: LATER }));

        expect(toldEntries(container)).toMatchObject([{ kind: "held", until: LATER }]);
    });

    it.each([
        [DepositEnding.CANCELLED, "listing_cancelled"],
        [DepositEnding.TIMED_OUT, "listing_cancelled"],
        [DepositEnding.DISPUTED, "sale_disputed"],
        [DepositEnding.REVERSED, "sale_reversed"],
    ] as const)("Should tell a deposit that ended as %s as %s", async (ending, kind) => {
        await announce(container, new DepositEndedEvent({ ...DEPOSIT, ending }));

        expect(toldEntries(container)).toMatchObject([{ kind }]);
    });
});
