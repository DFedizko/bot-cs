import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { COMMAND_DISPATCHER, EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import { FAKE_ELAPSED_MS } from "@/packages/external/clock/stopwatch.fake-adapter";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { BidPlacedEvent } from "@/contexts/trading/bidding/application/place-bid/bid-placed.event";
import type { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { OutpacedBidError } from "@/contexts/trading/bidding/application/place-bid/outpaced-bid.error";
import { BidOutcomeUnknownError } from "@/contexts/trading/bidding/application/place-bid/bid-outcome-unknown.error";
import { BidAttempt } from "@/contexts/trading/bidding/domain/bid-attempt/bid-attempt";
import {
    AUCTION_GATEWAY,
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    PLACE_BID_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";
import {
    ACCOUNT_ID,
    AUCTION_ID,
    contestedAuction,
    counterBid,
    openingBid,
    participationIn,
    reservedCoins,
    spyOnBids,
} from "./__builders__/contested-auction.builder";

const BID = 454;
const NEXT_BID = 459;
const THIRD_BID = 464;
const MAX_BID = 461;
const HIGH_MAX_BID = 4000;
const STEADY_CLIMB = Array.from({ length: BidAttempt.MAX_ATTEMPTS * 2 }, (_, index) => BID + index * 100);
const NOTHING_RESERVED = 0;

const place = (command: PlaceBidCommand): Promise<void> => container.get(PLACE_BID_HANDLER).handle(command);
const participate = (maxBid: number) =>
    container
        .get(AUCTION_PARTICIPATION_REPO)
        .save(buildParticipation({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, maxBid }));
const refusals = () => logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_REJECTED);

let container: Container;

describe("PlaceBidCommandHandler when a rival bids first", () => {
    it.each([
        ["StatTrak Glock-18 Water Elemental FT", 2417, 2483, [2417, 2441], 2441],
        ["M4A4 Tooth Fairy FT", 454, 461, [454, 459], 459],
        ["USP-S Sleeping Potion FT", 120, 123, [120, 121], 121],
        ["Glock-18 Candy Apple MW", 140, 142, [140, 141], 141],
        ["Glock-18 Nuclear Garden MW", 517, 521, [517], NOTHING_RESERVED],
    ])("Should handle the real refused opening bid on %s", async (_, bid, maxBid, sent, reserved) => {
        container = await contestedAuction({ rivalBids: [bid] });
        const bids = spyOnBids(container);

        await place(openingBid(bid, maxBid));

        expect([bids(), await reservedCoins(container)]).toEqual([sent, reserved]);
    });

    it("Should stop the real refused counter-bid on Glock-18 Candy Apple MW, whose max bid is 140", async () => {
        container = await contestedAuction({ rivalBids: [140] });
        await participate(140);
        const bids = spyOnBids(container);

        await place(counterBid(140));

        expect([bids(), await reservedCoins(container), await participationIn(container)]).toEqual([
            [140],
            NOTHING_RESERVED,
            undefined,
        ]);
    });

    it("Should bid the next value when it equals the max bid", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        const bids = spyOnBids(container);

        await place(openingBid(BID, NEXT_BID));

        expect(bids()).toEqual([BID, NEXT_BID]);
    });

    it("Should keep bidding through several refusals in a row", async () => {
        container = await contestedAuction({ rivalBids: [BID, NEXT_BID] });
        const bids = spyOnBids(container);

        await place(openingBid(BID, THIRD_BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, NEXT_BID, THIRD_BID], THIRD_BID]);
    });

    it("Should follow the refusals up to the max bid and no further", async () => {
        container = await contestedAuction({ rivalBids: [BID, NEXT_BID] });
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, NEXT_BID], NOTHING_RESERVED]);
    });

    it("Should keep a counter-bid within the max bid of its participation", async () => {
        container = await contestedAuction({ rivalBids: [BID, NEXT_BID] });
        await participate(MAX_BID);
        const bids = spyOnBids(container);

        await place(counterBid(BID));

        expect(bids()).toEqual([BID, NEXT_BID]);
    });

    it("Should join the auction with the accepted value and announce it", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await place(openingBid(BID, MAX_BID));

        const placed = publishSpy.mock.calls.flatMap(([events]) => events).filter((e) => e instanceof BidPlacedEvent);
        expect(placed.map(({ payload }) => payload.bidValue)).toEqual([NEXT_BID]);
        expect((await participationIn(container))?.getMaxBid()).toBe(MAX_BID);
    });

    it("Should stop, with nothing reserved, when the balance covers the first value but not the next", async () => {
        container = await contestedAuction({ rivalBids: [BID], balance: BID });
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID], NOTHING_RESERVED]);
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_UNAFFORDABLE)[0]?.fields).toEqual({
            depositId: AUCTION_ID,
            bidValue: NEXT_BID,
            availableBalance: BID,
        });
    });

    it("Should bid the next value with a balance that covers it but not both bids", async () => {
        container = await contestedAuction({ rivalBids: [BID], balance: NEXT_BID });

        await place(openingBid(BID, MAX_BID));

        expect(await reservedCoins(container)).toBe(NEXT_BID);
    });

    it("Should give up after a fixed number of tries, however far the max bid", async () => {
        container = await contestedAuction({ rivalBids: STEADY_CLIMB });
        const bids = spyOnBids(container);

        await place(openingBid(BID, HIGH_MAX_BID));

        expect([bids().length, await reservedCoins(container)]).toEqual([BidAttempt.MAX_ATTEMPTS, NOTHING_RESERVED]);
    });

    it("Should stop when the auction ended while the counter-bid was on its way", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        const bids = spyOnBids(container);

        await place(counterBid(BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID], NOTHING_RESERVED]);
    });

    it("Should reject as before when the next bid isn't higher than the refused one", async () => {
        container = await contestedAuction();
        jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid").mockRejectedValue(
            new OutpacedBidError({ auctionId: AUCTION_ID, bidValue: BID, nextBid: BID, reason: "" }),
        );

        await expect(place(openingBid(BID, MAX_BID))).rejects.toBeInstanceOf(OutpacedBidError);

        expect(await reservedCoins(container)).toBe(NOTHING_RESERVED);
    });

    it("Should confirm a second try whose outcome is unknown, without a third", async () => {
        container = await contestedAuction();
        const placeSpy = jest
            .spyOn(container.get(AUCTION_GATEWAY), "placeBid")
            .mockRejectedValueOnce(
                new OutpacedBidError({ auctionId: AUCTION_ID, bidValue: BID, nextBid: NEXT_BID, reason: "" }),
            )
            .mockRejectedValueOnce(new BidOutcomeUnknownError(AUCTION_ID, NEXT_BID, ""));

        await expect(place(openingBid(BID, MAX_BID))).rejects.toBeInstanceOf(BidOutcomeUnknownError);

        expect([placeSpy.mock.calls.length, await reservedCoins(container)]).toEqual([2, NOTHING_RESERVED]);
    });

    describe("Logging", () => {
        it("Should log each refusal with the next bid and whether it bids again", async () => {
            container = await contestedAuction({ rivalBids: [BID, NEXT_BID] });

            await place(openingBid(BID, MAX_BID));

            const common = {
                depositId: AUCTION_ID,
                maxBid: MAX_BID,
                latencyMs: FAKE_ELAPSED_MS,
                status: HttpStatus.BAD_REQUEST,
                responseBody: expect.objectContaining({ success: false }),
            };
            expect(refusals().map(({ level, fields }) => ({ level, fields }))).toEqual([
                { level: "warn", fields: { ...common, bidValue: BID, nextBid: NEXT_BID, decision: "bid_again" } },
                {
                    level: "warn",
                    fields: {
                        ...common,
                        bidValue: NEXT_BID,
                        nextBid: THIRD_BID,
                        decision: "stop",
                        stopReason: "next_bid_above_max",
                    },
                },
            ]);
        });

        it("Should record that it left because the next bid is above the max", async () => {
            container = await contestedAuction({ rivalBids: [BID] });
            const leftSpy = jest.spyOn(container.get(AUCTION_JOURNAL), "left");

            await place(openingBid(BID, BID));

            expect(leftSpy.mock.calls).toEqual([[AUCTION_ID, "next_bid_above_max"]]);
            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_LEFT)[0]?.fields).toEqual({
                depositId: AUCTION_ID,
                reason: "next_bid_above_max",
                nextBid: NEXT_BID,
                maxBid: BID,
            });
        });

        it("Should tell every try and refusal, and why it left, when the auction finishes", async () => {
            container = await contestedAuction({ rivalBids: [BID, NEXT_BID] });
            const auction = { auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: "M4A4", maxBid: MAX_BID };
            container.get(AUCTION_JOURNAL).approved(auction);

            await place(openingBid(BID, MAX_BID));

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_FINISHED)[0]?.fields).toMatchObject({
                outcome: "left",
                leftReason: "next_bid_above_max",
                bids: { count: 2, values: [BID, NEXT_BID], placed: 0, rejected: 2, failed: 0 },
            });
        });

        it.each([
            ["bids again", MAX_BID],
            ["leaves", BID],
        ])("Shouldn't end as a failed command when it %s", async (_, maxBid) => {
            container = await contestedAuction({ rivalBids: [BID] });

            await container.get(COMMAND_DISPATCHER).dispatch(openingBid(BID, maxBid), {});

            expect(logged(container).entriesOf(PACKAGES_LOG_EVENTS.COMMAND_FAILED)).toEqual([]);
        });
    });
});
