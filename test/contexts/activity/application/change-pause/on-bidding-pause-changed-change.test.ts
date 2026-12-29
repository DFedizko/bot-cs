import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { activityMessageSchema } from "@/contexts/activity/external/validation/watch-activity.response-schema";
import { BiddingPauseChangedEvent } from "@/contexts/shared-kernel/events/bidding-pause-changed.event";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { announce, toldEntries } from "../__builders__/activity.builder";
import { ACCOUNT_ID, LATER } from "../__builders__/commands.builder";
import { firstMessage } from "../__builders__/watching.builder";

const PAUSED = { accountId: ACCOUNT_ID, paused: true, since: START_OF_TEST_MS, at: START_OF_TEST_MS };
const RESUMED = { accountId: ACCOUNT_ID, paused: false, since: null, at: LATER };

let container: Container;

describe("OnBiddingPauseChangedChange", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell that the bidding was paused and then resumed", async () => {
        await announce(container, new BiddingPauseChangedEvent(PAUSED), new BiddingPauseChangedEvent(RESUMED));

        expect(toldEntries(container)).toEqual([
            { kind: "bidding_paused", accountId: ACCOUNT_ID, at: START_OF_TEST_MS },
            { kind: "bidding_resumed", accountId: ACCOUNT_ID, at: LATER },
        ]);
    });

    it("Should tell a new page what the docs promise", async () => {
        await announce(container, new BiddingPauseChangedEvent(PAUSED));

        const message = await firstMessage(container);

        expect(activityMessageSchema.safeParse(message).success).toBe(true);
        expect(message).toMatchObject({ data: { bidding: { paused: true, since: START_OF_TEST_MS } } });
    });
});
