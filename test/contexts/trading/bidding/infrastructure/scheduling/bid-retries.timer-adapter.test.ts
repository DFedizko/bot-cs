import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { PostponeReason } from "@/contexts/trading/bidding/application/place-bid/bid-retries";
import { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { BID_RETRIES, BIDDING_CLOCK, BIDDING_TIMER } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { BidRetriesTimerAdapter } from "@/contexts/trading/bidding/infrastructure/scheduling/bid-retries.timer-adapter";

const { BATCH_GAP_MS, BATCH_SIZE, BLOCK_MS, LOCK_MS } = BidRetriesTimerAdapter;
const LATER_MS = 20_000;
const FIRST_BID = new PlaceBidCommand({ auctionId: 1, accountId: 1, bidValue: 100 });
const OTHER_BID = new PlaceBidCommand({ auctionId: 2, accountId: 1, bidValue: 100 });

const timer = () => container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
const clock = () => container.get(BIDDING_CLOCK) as ClockFakeAdapter;
const retries = () => container.get(BID_RETRIES);
const spyOnDispatch = () => jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

let container: Container;

describe("BidRetriesTimerAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should place the bid again a few seconds after a lock timeout", () => {
        const dispatchSpy = spyOnDispatch();
        retries().schedule(FIRST_BID, PostponeReason.LOCKED);

        const delays = timer().delays;
        timer().runNext();

        expect([delays, dispatchSpy.mock.calls]).toEqual([[LOCK_MS], [[FIRST_BID]]]);
    });

    it("Should wait for the end of the block, counted from its first refusal", () => {
        retries().schedule(FIRST_BID, PostponeReason.BLOCKED);
        clock().advance(LATER_MS);

        retries().schedule(OTHER_BID, PostponeReason.BLOCKED);

        expect(timer().delays).toEqual([BLOCK_MS, BLOCK_MS - LATER_MS]);
    });

    it("Should keep waiting when a block starts during a lock timeout", () => {
        const dispatchSpy = spyOnDispatch();
        retries().schedule(FIRST_BID, PostponeReason.LOCKED);
        retries().schedule(OTHER_BID, PostponeReason.BLOCKED);
        clock().advance(LOCK_MS);

        timer().runNext();

        expect(dispatchSpy).not.toHaveBeenCalled();
        expect(timer().delays).toEqual([BLOCK_MS, BLOCK_MS - LOCK_MS]);
    });

    it("Should spread the retries of many auctions after a block", () => {
        const bids = Array.from(
            { length: BATCH_SIZE + 1 },
            (_, index) => new PlaceBidCommand({ auctionId: index + 1, accountId: 1, bidValue: 100 }),
        );

        bids.forEach((bid) => retries().schedule(bid, PostponeReason.BLOCKED));

        const sameTime = timer().delays.filter((delayMs) => delayMs === BLOCK_MS);
        expect([sameTime.length, timer().delays.at(-1)]).toEqual([BATCH_SIZE, BLOCK_MS + BATCH_GAP_MS]);
    });

    it("Should wait only once for an auction", () => {
        retries().schedule(FIRST_BID, PostponeReason.LOCKED);

        retries().schedule(FIRST_BID, PostponeReason.LOCKED);

        expect(timer().delays).toHaveLength(1);
    });
});
