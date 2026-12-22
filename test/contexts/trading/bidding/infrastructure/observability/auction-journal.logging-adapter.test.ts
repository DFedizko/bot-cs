import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import type { JournalBid } from "@/contexts/trading/bidding/application/auction-journal";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import {
    AUCTION_JOURNAL,
    BIDDING_CLOCK,
    BIDDING_TIMER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { type ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const ACCOUNT_ID = 303119;
const RIVAL_ID = 777;
const AUCTION_ID = 9001;
const ITEM_NAME = "M4A4 | Cyber Security (Field-Tested)";
const MAX_BID = 1300;
const FIRST_BID = 1200;
const RIVAL_BID = 1212;
const COUNTER_BID = 1225;
const LATENCY_MS = 87;
const COUNTER_LATENCY_MS = 64;
const AUCTION_SECONDS = 180;
const ENDS_AT_SECONDS = START_OF_TEST_MS / 1000 + AUCTION_SECONDS;
const ENDS_AT_MS = ENDS_AT_SECONDS * 1000;
const GRACE_MS = 10_000;
const AFTER_THE_END_MS = AUCTION_SECONDS * 1000 + GRACE_MS;

const EXTENDED_END_MS = ENDS_AT_MS + 60_000;
const placedFirstBid: JournalBid = {
    auctionId: AUCTION_ID,
    value: FIRST_BID,
    latencyMs: LATENCY_MS,
    outcome: "placed",
    highestBid: FIRST_BID,
    bidderId: ACCOUNT_ID,
};

const finished = (container: Container) => logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_FINISHED);
const timerOf = (container: Container) => container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
const clockOf = (container: Container) => container.get(BIDDING_CLOCK) as ClockFakeAdapter;

const joinAndCounterBid = (container: Container) => {
    const journal = container.get(AUCTION_JOURNAL);
    journal.approved({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: ITEM_NAME, maxBid: MAX_BID });
    journal.bid({
        auctionId: AUCTION_ID,
        value: FIRST_BID,
        latencyMs: LATENCY_MS,
        outcome: "placed",
        highestBid: FIRST_BID,
        bidderId: ACCOUNT_ID,
        endsAt: ENDS_AT_MS,
    });
    journal.changed({ auctionId: AUCTION_ID, bidderId: RIVAL_ID, value: RIVAL_BID, endsAt: ENDS_AT_SECONDS });
    journal.bid({ auctionId: AUCTION_ID, value: COUNTER_BID, latencyMs: COUNTER_LATENCY_MS, outcome: "rejected" });
    return journal;
};

const endTheAuction = (container: Container) => {
    clockOf(container).advance(AFTER_THE_END_MS);
    timerOf(container).runNext();
    timerOf(container).runNext();
    timerOf(container).runNext();
};

let container: Container;

describe("AuctionJournalLoggingAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should write one wide event when the auction ends", () => {
        joinAndCounterBid(container);

        endTheAuction(container);

        expect(finished(container)).toHaveLength(1);
    });

    it("Should tell the auction, its item, our bids, the rival bids and the highest bid", () => {
        joinAndCounterBid(container);

        endTheAuction(container);

        expect(finished(container)[0]).toMatchObject({
            level: "info",
            fields: {
                accountId: ACCOUNT_ID,
                depositId: AUCTION_ID,
                itemName: ITEM_NAME,
                maxBid: MAX_BID,
                bids: { count: 2, values: [FIRST_BID, COUNTER_BID], placed: 1, rejected: 1, failed: 0 },
                bidLatenciesMs: [LATENCY_MS, COUNTER_LATENCY_MS],
                rivalBids: [{ value: RIVAL_BID, bidderId: RIVAL_ID, at: new Date(START_OF_TEST_MS).toISOString() }],
                highestBid: RIVAL_BID,
                durationMs: AFTER_THE_END_MS,
            },
        });
    });

    it("Should tell it lost when a rival was the highest bidder at the end", () => {
        joinAndCounterBid(container);

        endTheAuction(container);

        expect(finished(container)[0].fields.outcome).toBe("lost");
    });

    it("Should tell it won when the account was the highest bidder at the end", () => {
        const journal = joinAndCounterBid(container);
        journal.changed({ auctionId: AUCTION_ID, bidderId: ACCOUNT_ID, value: COUNTER_BID, endsAt: ENDS_AT_SECONDS });

        endTheAuction(container);

        expect(finished(container)[0].fields).toMatchObject({ outcome: "won", highestBid: COUNTER_BID });
    });

    it("Should tell it lost when the answer of our bid came after the update of the rival who beat it", () => {
        const journal = container.get(AUCTION_JOURNAL);
        journal.approved({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: ITEM_NAME, maxBid: MAX_BID });
        journal.changed({ auctionId: AUCTION_ID, bidderId: RIVAL_ID, value: RIVAL_BID, endsAt: ENDS_AT_MS });
        journal.bid({ ...placedFirstBid, endsAt: ENDS_AT_MS });

        endTheAuction(container);

        expect(finished(container)[0]?.fields).toMatchObject({ outcome: "lost", highestBid: RIVAL_BID });
    });

    it("Should wait for the end the last bid extended, not for the earlier one a late answer tells", () => {
        const journal = container.get(AUCTION_JOURNAL);
        journal.approved({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: ITEM_NAME, maxBid: MAX_BID });
        journal.changed({ auctionId: AUCTION_ID, bidderId: RIVAL_ID, value: RIVAL_BID, endsAt: EXTENDED_END_MS });
        journal.bid({ ...placedFirstBid, endsAt: ENDS_AT_MS });

        endTheAuction(container);

        expect(finished(container)).toEqual([]);
    });

    it("Should tell it won, with every try, when a retry was accepted after the rival's update", () => {
        const journal = container.get(AUCTION_JOURNAL);
        journal.approved({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: ITEM_NAME, maxBid: MAX_BID });
        journal.bid({ auctionId: AUCTION_ID, value: FIRST_BID, latencyMs: LATENCY_MS, outcome: "rejected" });
        journal.changed({ auctionId: AUCTION_ID, bidderId: RIVAL_ID, value: FIRST_BID, endsAt: ENDS_AT_MS });
        journal.bid({ ...placedFirstBid, value: RIVAL_BID, highestBid: RIVAL_BID, endsAt: ENDS_AT_MS });

        endTheAuction(container);

        expect(finished(container)[0]?.fields).toMatchObject({
            outcome: "won",
            bids: { count: 2, values: [FIRST_BID, RIVAL_BID], placed: 1, rejected: 1 },
        });
    });

    it("Should count a bid whose outcome was unknown as placed once it is confirmed", () => {
        const journal = container.get(AUCTION_JOURNAL);
        journal.approved({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: ITEM_NAME, maxBid: MAX_BID });
        journal.bid({ auctionId: AUCTION_ID, value: FIRST_BID, latencyMs: LATENCY_MS, outcome: "failed" });
        journal.confirmed({ auctionId: AUCTION_ID, value: FIRST_BID, bidderId: ACCOUNT_ID, endsAt: ENDS_AT_MS });

        endTheAuction(container);

        expect(finished(container)[0]?.fields).toMatchObject({
            outcome: "won",
            bids: { count: 1, placed: 1, failed: 0 },
            highestBid: FIRST_BID,
        });
    });

    it("Should not finish before the auction ends", () => {
        joinAndCounterBid(container);

        timerOf(container).runNext();
        timerOf(container).runNext();

        expect(finished(container)).toEqual([]);
    });

    it("Should finish at once, with the reason, when the account leaves", () => {
        const journal = joinAndCounterBid(container);

        journal.left(AUCTION_ID, "next_bid_above_max");

        expect(finished(container)[0].fields).toMatchObject({ outcome: "left", leftReason: "next_bid_above_max" });
    });

    it("Should finish at once as cancelled, not won, when the auction closed before its end", () => {
        joinAndCounterBid(container).cancelled(AUCTION_ID);

        expect(finished(container)[0]?.fields).toMatchObject({ outcome: "cancelled" });
    });

    it("Should finish an auction resumed after a restart by who leads it at the end", () => {
        const resumed = { auctionId: AUCTION_ID, accountId: ACCOUNT_ID, maxBid: MAX_BID, endsAt: ENDS_AT_MS };
        container.get(AUCTION_JOURNAL).resumed({ ...resumed, highestBid: FIRST_BID, bidderId: ACCOUNT_ID });
        clockOf(container).advance(AFTER_THE_END_MS);
        timerOf(container).runNext();

        expect(finished(container)[0]?.fields).toMatchObject({ outcome: "won", resumed: true, highestBid: FIRST_BID });
    });

    it("Should tell an approved auction it never joined", () => {
        container
            .get(AUCTION_JOURNAL)
            .approved({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: ITEM_NAME, maxBid: MAX_BID });

        timerOf(container).runNext();

        expect(finished(container)[0].fields).toMatchObject({ outcome: "not_joined", bids: { count: 0 } });
    });

    it("Should ignore the changes of auctions it does not follow", () => {
        container
            .get(AUCTION_JOURNAL)
            .changed({ auctionId: AUCTION_ID, bidderId: RIVAL_ID, value: RIVAL_BID, endsAt: ENDS_AT_SECONDS });

        endTheAuction(container);

        expect(finished(container)).toEqual([]);
    });
});
