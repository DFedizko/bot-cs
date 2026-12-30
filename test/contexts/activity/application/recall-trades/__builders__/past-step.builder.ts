import type { PastTradeStep } from "@/contexts/activity/application/account-activity/account-activity";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { ITEM_ID, ITEM_NAME, RIVAL_BID } from "../../__builders__/commands.builder";

export const pastStep = (past: Pick<PastTradeStep, "factKey" | "step"> & Partial<PastTradeStep>): PastTradeStep => ({
    itemId: ITEM_ID,
    itemName: ITEM_NAME,
    at: START_OF_TEST_MS,
    priceCents: RIVAL_BID,
    profitCents: null,
    until: null,
    details: null,
    ...past,
});
