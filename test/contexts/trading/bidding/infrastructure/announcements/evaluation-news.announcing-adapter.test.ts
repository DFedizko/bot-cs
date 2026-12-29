import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ItemJudgedEvent } from "@/contexts/shared-kernel/events/item-judged.event";
import { ItemsSeenEvent } from "@/contexts/shared-kernel/events/items-seen.event";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { collectAnnounced, runAnnouncements } from "@/contexts/trading/bidding/__builders__/announced.builder";
import {
    AUCTION_ENDS_AT,
    evaluateItemCommand,
} from "@/contexts/trading/bidding/application/evaluate-item/__mocks__/evaluate-item.command.mock";
import {
    itemDetails,
    sellerRecord,
} from "@/contexts/trading/bidding/application/evaluate-item/__mocks__/item-details.mock";
import { EvaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/evaluate-item.command";
import { maxForPercentage } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import {
    ANNOUNCEMENT_TIMER,
    BIDDING_CLOCK,
    EVALUATE_ITEM_HANDLER,
    WANTED_ITEM_REPOSITORY,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const APPROVING_RULE = "-4.05";
const REJECTING_RULE = "-4.06";
const MAX_CENTS = 3_647;
const ONE_SECOND_MS = 1_000;
const PEAK_PER_MINUTE = 300;
const COMMAND = evaluateItemCommand();
const { accountId, itemName } = COMMAND;

let container: Container;

const evaluate = (changes: Partial<EvaluateItemCommand> = {}): Promise<void> =>
    container.get(EVALUATE_ITEM_HANDLER).handle(new EvaluateItemCommand({ ...COMMAND, ...changes }));
const evaluateMany = (names: string[]) => Promise.all(names.map((name) => evaluate({ itemName: name })));
const want = async (percentage: string, enabled = true): Promise<void> => {
    const wanted = buildWantedItem({ accountId, name: itemName, maxFor: maxForPercentage(percentage) });
    if (!enabled) wanted.disable();
    await container.get(WANTED_ITEM_REPOSITORY).save(wanted);
};

describe("EvaluationNewsAnnouncingAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should group the items nobody wants in one message a second, even at a peak", async () => {
        const announced = collectAnnounced(container, ItemsSeenEvent.EVENT_NAME);
        const timer = container.get(ANNOUNCEMENT_TIMER) as HeldTimerFakeAdapter;

        await evaluateMany(Array.from({ length: PEAK_PER_MINUTE }, (_, index) => `Item ${index + 1}`));
        const delays = timer.delays;
        timer.runNext();
        runAnnouncements(container);

        expect(delays).toEqual([ONE_SECOND_MS]);
        expect(announced).toEqual([
            { accountId, count: PEAK_PER_MINUTE, latestName: `Item ${PEAK_PER_MINUTE}`, at: START_OF_TEST_MS },
        ]);
    });

    it("Should tell when it checked the last item, not when it tells the group", async () => {
        const announced = collectAnnounced(container, ItemsSeenEvent.EVENT_NAME);
        const clock = new ClockFakeAdapter();
        container.rebind(BIDDING_CLOCK).toConstantValue(clock);
        await evaluate();

        clock.advance(ONE_SECOND_MS);
        (container.get(ANNOUNCEMENT_TIMER) as HeldTimerFakeAdapter).runNext();
        runAnnouncements(container);

        expect(announced).toMatchObject([{ at: START_OF_TEST_MS }]);
    });

    it("Should count again from zero after each message", async () => {
        const announced = collectAnnounced(container, ItemsSeenEvent.EVENT_NAME);
        const timer = container.get(ANNOUNCEMENT_TIMER) as HeldTimerFakeAdapter;
        await evaluateMany(["First", "Second"]);
        timer.runNext();
        runAnnouncements(container);

        await evaluateMany(["Third"]);
        timer.runNext();
        runAnnouncements(container);

        expect(announced).toMatchObject([{ count: 2 }, { count: 1, latestName: "Third" }]);
    });

    it("Should announce an approved item with the rule and what is known of it", async () => {
        const announced = collectAnnounced(container, ItemJudgedEvent.EVENT_NAME);
        await want(APPROVING_RULE);

        await evaluate({ details: itemDetails, seller: sellerRecord });
        runAnnouncements(container);

        expect(announced).toEqual([
            {
                accountId,
                itemId: COMMAND.itemId,
                at: START_OF_TEST_MS,
                verdict: "approved",
                itemName,
                priceCents: COMMAND.price,
                recommendedPriceCents: COMMAND.referencePrice,
                maxCents: MAX_CENTS,
                rule: { type: "percentage", value: APPROVING_RULE },
                isAuction: true,
                endsAt: AUCTION_ENDS_AT,
                details: itemDetails,
                seller: sellerRecord,
            },
        ]);
    });

    it("Should announce the items it refuses or skips", async () => {
        const announced = collectAnnounced(container, ItemJudgedEvent.EVENT_NAME);
        await want(REJECTING_RULE);
        await evaluate();
        await want(REJECTING_RULE, false);
        await evaluate({ endsAt: undefined, inAuction: false });

        runAnnouncements(container);

        expect(announced).toMatchObject([
            { verdict: "rejected", details: null, seller: null },
            { verdict: "skipped", isAuction: false, endsAt: null },
        ]);
    });

    it("Should tell an item without a recommended price as unknown, never as zero", async () => {
        const announced = collectAnnounced(container, ItemJudgedEvent.EVENT_NAME);
        await want(REJECTING_RULE);

        await evaluate({ referencePrice: 0 }).catch(() => undefined);
        runAnnouncements(container);

        expect(announced).toMatchObject([{ recommendedPriceCents: null }]);
    });
});
