import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { activityAfter } from "../__builders__/activity.builder";
import {
    COUNTER_BID,
    ENDS_AT,
    LATER,
    MAX_CENTS,
    RIVAL_BID,
    SECOND,
    decided,
    followed,
} from "../__builders__/commands.builder";

let container: Container;

describe("FollowAuctionCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter());
    });

    it("Should keep the highest bid when an older one arrives late", async () => {
        const { skins } = await activityAfter(
            container,
            decided(),
            followed("us", COUNTER_BID, { at: LATER }),
            followed("other", RIVAL_BID),
        );

        expect(skins).toMatchObject([{ step: "leading", highestBid: { priceCents: COUNTER_BID, by: "us" } }]);
    });

    it("Should follow an end time that moves", async () => {
        const movedEnd = ENDS_AT + 10 * SECOND;

        const { skins } = await activityAfter(container, decided(), followed("other", RIVAL_BID, { endsAt: movedEnd }));

        expect(skins).toMatchObject([{ endsAt: movedEnd }]);
    });

    it("Should open a card for an auction resumed after a restart", async () => {
        const { skins } = await activityAfter(container, followed("us", RIVAL_BID));

        expect(skins).toMatchObject([{ maxCents: MAX_CENTS, openingPriceCents: null, rule: null, seller: null }]);
    });
});
