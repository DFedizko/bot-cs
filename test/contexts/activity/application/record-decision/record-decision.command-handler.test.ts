import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { activityAfter, toldEntries, happen } from "../__builders__/activity.builder";
import {
    AVAILABLE,
    ENDS_AT,
    ITEM_ID,
    LATER,
    MAX_CENTS,
    OPENING_PRICE,
    decided,
} from "../__builders__/commands.builder";

const OPEN_CARDS_LIMIT = 100;
const manyItems = (count: number): string[] => Array.from({ length: count }, (_, index) => `item-${index}`);

let container: Container;

describe("RecordDecisionCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter());
    });

    it("Should open a card with what is known of an approved item", async () => {
        const { skins } = await activityAfter(container, decided());

        expect(skins).toMatchObject([
            {
                itemId: ITEM_ID,
                stage: "bidding",
                openingPriceCents: OPENING_PRICE,
                maxCents: MAX_CENTS,
                rule: { type: "value", value: MAX_CENTS },
                firstSeenAt: START_OF_TEST_MS,
                endsAt: ENDS_AT,
                highestBid: null,
                respondedInMs: null,
            },
        ]);
    });

    it.each(["rejected", "skipped"] as const)("Should open no card for a %s item", async (verdict) => {
        const { skins } = await activityAfter(container, decided({ verdict }));

        expect(skins).toEqual([]);
    });

    it("Should remember when the last item matched", async () => {
        const { lastMatchAt } = await activityAfter(container, decided(), decided({ verdict: "rejected", at: LATER }));

        expect(lastMatchAt).toBe(START_OF_TEST_MS);
    });

    it("Should keep a limited number of cards", async () => {
        const approvals = manyItems(OPEN_CARDS_LIMIT + 1).map((itemId) => decided({ itemId }));

        const { skins } = await activityAfter(container, ...approvals);

        expect(skins).toHaveLength(OPEN_CARDS_LIMIT);
    });

    it("Should tell by how much a price passed our maximum", async () => {
        await happen(container, decided({ verdict: "rejected", priceCents: MAX_CENTS + AVAILABLE }));

        expect(toldEntries(container)).toMatchObject([{ kind: "rejected", overMaxCents: AVAILABLE }]);
    });

    it("Should tell nothing over the maximum for a price below it", async () => {
        await happen(container, decided());

        expect(toldEntries(container)).toMatchObject([{ kind: "approved", overMaxCents: 0 }]);
    });
});
