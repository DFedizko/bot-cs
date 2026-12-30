import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { activityAfter, toldEntries, happen } from "../__builders__/activity.builder";
import {
    AVAILABLE,
    COUNTER_BID,
    LATER,
    OPENING_PRICE,
    RIVAL_BID,
    decided,
    followed,
    placed,
    refused,
} from "../__builders__/commands.builder";

const RESPONSE_MS = 140;

let container: Container;

describe("RecordBidAnswerCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter());
    });

    it("Should follow the bids of both sides", async () => {
        const { skins } = await activityAfter(
            container,
            decided(),
            placed(OPENING_PRICE),
            followed("other", RIVAL_BID, { at: LATER }),
            placed(COUNTER_BID, { at: LATER, respondedInMs: RESPONSE_MS }),
        );

        expect(skins).toMatchObject([
            {
                step: "bid_placed",
                highestBid: { priceCents: COUNTER_BID, by: "us" },
                ladder: { total: 3, ours: 2 },
                respondedInMs: RESPONSE_MS,
            },
        ]);
    });

    it.each([
        ["leading", followed("us", OPENING_PRICE)],
        ["outbid", followed("other", RIVAL_BID)],
    ] as const)("Should still say %s when the answer to our bid comes after it", async (step, known) => {
        const { skins } = await activityAfter(container, decided(), known, placed(OPENING_PRICE, { at: LATER }));

        expect(skins).toMatchObject([{ step }]);
    });

    it("Should show why our bid was refused", async () => {
        const { skins } = await activityAfter(container, decided(), refused());

        expect(skins).toMatchObject([
            { refusal: { reason: "low_balance", priceCents: OPENING_PRICE, availableCents: AVAILABLE } },
        ]);
    });

    it("Should forget the refusal once a bid is placed", async () => {
        const { skins } = await activityAfter(container, decided(), refused(), placed(OPENING_PRICE));

        expect(skins).toMatchObject([{ refusal: null }]);
    });

    it("Should tell a bid the marketplace never answered", async () => {
        await happen(container, refused({ outcome: "unanswered", refusal: null }));

        expect(toldEntries(container)).toMatchObject([{ kind: "bid_refused", reason: "no_answer" }]);
    });
});
