import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { AuctionChangedEvent } from "@/contexts/shared-kernel/events/auction-changed.event";
import { AuctionEndedEvent } from "@/contexts/shared-kernel/events/auction-ended.event";
import { BidAnsweredEvent } from "@/contexts/shared-kernel/events/bid-answered.event";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { collectAnnounced, runAnnouncements } from "@/contexts/trading/bidding/__builders__/announced.builder";
import type { AuctionJournal } from "@/contexts/trading/bidding/application/auction-journal";
import {
    AUCTION_JOURNAL,
    BIDDING_CLOCK,
    BIDDING_TIMER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { type ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const ACCOUNT_ID = 303119;
const RIVAL_ID = 777;
const AUCTION_ID = 9001;
const ITEM_NAME = "M4A4 | Cyber Security (Field-Tested)";
const MAX_BID = 1300;
const OUR_BID = 1200;
const RIVAL_PRICE = 1212;
const COUNTER_BID = 1225;
const LAST_BID = 1250;
const AVAILABLE = 300;
const LATENCY_MS = 87;
const RESPONSE_MS = 140;
const ENDS_AT = START_OF_TEST_MS + 180_000;
const AFTER_THE_END_MS = 190_000;
const OURS = { accountId: ACCOUNT_ID, itemId: AUCTION_ID };
const APPROVED = { auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: ITEM_NAME, maxBid: MAX_BID };
const RIVAL_BID = { auctionId: AUCTION_ID, bidderId: RIVAL_ID, value: RIVAL_PRICE, endsAt: ENDS_AT, numberOfBids: 2 };

let container: Container;
let journal: AuctionJournal;

const placeBid = (value: number): void =>
    journal.bid({
        auctionId: AUCTION_ID,
        value,
        latencyMs: LATENCY_MS,
        outcome: "placed",
        highestBid: value,
        bidderId: ACCOUNT_ID,
        endsAt: ENDS_AT,
    });
const advance = (ms: number): void => (container.get(BIDDING_CLOCK) as ClockFakeAdapter).advance(ms);
const endTheAuction = (): void => {
    advance(AFTER_THE_END_MS);
    const timer = container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
    timer.delays.forEach(() => timer.runNext());
};

describe("AuctionJournalLoggingAdapter: announcements", () => {
    beforeEach(() => {
        container = testContainer();
        journal = container.get(AUCTION_JOURNAL);
    });

    it("Should announce a placed bid", () => {
        const announced = collectAnnounced(container, BidAnsweredEvent.EVENT_NAME);
        journal.approved(APPROVED);

        placeBid(OUR_BID);
        runAnnouncements(container);

        expect(announced).toEqual([
            {
                ...OURS,
                at: START_OF_TEST_MS,
                outcome: "placed",
                priceCents: OUR_BID,
                isCounterBid: false,
                respondedInMs: null,
                refusal: null,
                availableCents: null,
                endsAt: ENDS_AT,
            },
        ]);
    });

    it("Should tell how long our answer to another bidder took", () => {
        const announced = collectAnnounced(container, BidAnsweredEvent.EVENT_NAME);
        journal.approved(APPROVED);
        placeBid(OUR_BID);
        journal.changed(RIVAL_BID);
        advance(RESPONSE_MS);

        placeBid(COUNTER_BID);
        placeBid(LAST_BID);
        runAnnouncements(container);

        expect(announced).toMatchObject([
            { isCounterBid: false, respondedInMs: null },
            { isCounterBid: true, respondedInMs: RESPONSE_MS },
            { isCounterBid: true, respondedInMs: null },
        ]);
    });

    it("Should count the answer from a refusal that told of another bid", () => {
        const announced = collectAnnounced(container, BidAnsweredEvent.EVENT_NAME);
        journal.approved(APPROVED);
        const refused = { auctionId: AUCTION_ID, value: OUR_BID, latencyMs: LATENCY_MS, outcome: "rejected" } as const;
        journal.bid({ ...refused, refusal: "already_placed" });
        advance(RESPONSE_MS);

        placeBid(RIVAL_PRICE);
        runAnnouncements(container);

        expect(announced).toMatchObject([
            { outcome: "refused", refusal: "already_placed", isCounterBid: false },
            { outcome: "placed", respondedInMs: RESPONSE_MS, isCounterBid: false },
        ]);
    });

    it("Should announce a bid without an answer", () => {
        const announced = collectAnnounced(container, BidAnsweredEvent.EVENT_NAME);
        journal.approved(APPROVED);

        journal.bid({ auctionId: AUCTION_ID, value: OUR_BID, latencyMs: LATENCY_MS, outcome: "failed" });
        runAnnouncements(container);

        expect(announced).toMatchObject([{ outcome: "unanswered", priceCents: OUR_BID }]);
    });

    it("Should announce a bid it found to be placed after no answer came", () => {
        const announced = collectAnnounced(container, BidAnsweredEvent.EVENT_NAME);
        journal.approved(APPROVED);
        journal.bid({ auctionId: AUCTION_ID, value: OUR_BID, latencyMs: LATENCY_MS, outcome: "failed" });

        journal.confirmed({ auctionId: AUCTION_ID, value: OUR_BID, bidderId: ACCOUNT_ID, endsAt: ENDS_AT });
        runAnnouncements(container);

        expect(announced).toMatchObject([{ outcome: "unanswered" }, { outcome: "placed", endsAt: ENDS_AT }]);
    });

    it("Should announce a bid the balance doesn't cover with the money there is", () => {
        const announced = collectAnnounced(container, BidAnsweredEvent.EVENT_NAME);
        journal.approved(APPROVED);

        journal.unaffordable({ auctionId: AUCTION_ID, value: OUR_BID, available: AVAILABLE });
        runAnnouncements(container);

        expect(announced).toMatchObject([
            { outcome: "refused", refusal: "low_balance", priceCents: OUR_BID, availableCents: AVAILABLE },
        ]);
    });

    it("Should announce who leads without telling who the other bidder is", () => {
        const announced = collectAnnounced(container, AuctionChangedEvent.EVENT_NAME);
        journal.approved(APPROVED);

        journal.changed(RIVAL_BID);
        journal.changed({ ...RIVAL_BID, bidderId: ACCOUNT_ID, value: COUNTER_BID, numberOfBids: 3 });
        runAnnouncements(container);

        const change = { ...OURS, at: START_OF_TEST_MS, itemName: ITEM_NAME, maxCents: MAX_BID, endsAt: ENDS_AT };
        expect(announced).toEqual([
            { ...change, highestBidCents: RIVAL_PRICE, leader: "other", numberOfBids: 2 },
            { ...change, highestBidCents: COUNTER_BID, leader: "us", numberOfBids: 3 },
        ]);
    });

    it("Should announce nothing about auctions the bot is not in", () => {
        const announced = collectAnnounced(container, AuctionChangedEvent.EVENT_NAME);

        journal.changed(RIVAL_BID);
        runAnnouncements(container);

        expect(announced).toEqual([]);
    });

    it("Should announce an auction resumed after a restart", () => {
        const announced = collectAnnounced(container, AuctionChangedEvent.EVENT_NAME);

        journal.resumed({ ...APPROVED, endsAt: ENDS_AT, highestBid: OUR_BID, bidderId: ACCOUNT_ID, numberOfBids: 4 });
        runAnnouncements(container);

        expect(announced).toMatchObject([
            { itemName: ITEM_NAME, maxCents: MAX_BID, highestBidCents: OUR_BID, leader: "us", numberOfBids: 4 },
        ]);
    });

    it("Should announce a won auction with its price", () => {
        const announced = collectAnnounced(container, AuctionEndedEvent.EVENT_NAME);
        journal.approved(APPROVED);
        placeBid(OUR_BID);

        endTheAuction();
        runAnnouncements(container);

        const at = START_OF_TEST_MS + AFTER_THE_END_MS;
        expect(announced).toEqual([{ ...OURS, at, outcome: "won", highestBidCents: OUR_BID, maxCents: MAX_BID }]);
    });

    it("Should announce a lost auction", () => {
        const announced = collectAnnounced(container, AuctionEndedEvent.EVENT_NAME);
        journal.approved(APPROVED);
        journal.changed(RIVAL_BID);

        endTheAuction();
        runAnnouncements(container);

        expect(announced).toMatchObject([{ outcome: "lost", highestBidCents: RIVAL_PRICE }]);
    });

    it("Should announce an auction the account left", () => {
        const announced = collectAnnounced(container, AuctionEndedEvent.EVENT_NAME);
        journal.approved(APPROVED);

        journal.left(AUCTION_ID, "next_bid_above_max");
        runAnnouncements(container);

        expect(announced).toMatchObject([{ outcome: "left", maxCents: MAX_BID }]);
    });
});
