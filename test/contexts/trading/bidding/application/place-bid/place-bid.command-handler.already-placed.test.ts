import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { COMMAND_DISPATCHER, EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { BidPlacedEvent } from "@/contexts/trading/bidding/application/place-bid/bid-placed.event";
import type { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    PLACE_BID_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";
import {
    ACCOUNT_ID,
    AUCTION_ID,
    beforeEachAnswer,
    contestedAuction,
    counterBid,
    openingBid,
    participationIn,
    reportBid,
    reservedCoins,
    spyOnBids,
} from "./__builders__/contested-auction.builder";

const BID = 454;
const NEXT_BID = 459;
const THIRD_BID = 464;
const MAX_BID = 461;
const HIGH_MAX_BID = 470;
const NOTHING_RESERVED = 0;
const OTHER_ACCOUNT_ID = 900005;
const ABOVE_MAX = "next_bid_above_max";

const place = (command: PlaceBidCommand): Promise<void> => container.get(PLACE_BID_HANDLER).handle(command);
const participate = (maxBid: number) =>
    container
        .get(AUCTION_PARTICIPATION_REPO)
        .save(buildParticipation({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, maxBid }));
const entries = (event: string) => logged(container).entriesOf(event);

let container: Container;

describe("PlaceBidCommandHandler when someone already placed a higher bid", () => {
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

    it("Should resign from the real refused counter-bid on Glock-18 Candy Apple MW, whose max bid is 140", async () => {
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

    it("Should keep a counter-bid within the max bid of its participation", async () => {
        container = await contestedAuction({ rivalBids: [BID, NEXT_BID] });
        await participate(MAX_BID);
        const bids = spyOnBids(container);

        await place(counterBid(BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, NEXT_BID], NOTHING_RESERVED]);
    });

    it("Should join with the accepted value and announce only that one", async () => {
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
        expect(entries(BIDDING_LOG_EVENTS.BID_UNAFFORDABLE)[0]?.fields).toMatchObject({ bidValue: NEXT_BID });
    });

    it("Should do nothing when a newer bid of ours already answered the rival", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        await participate(HIGH_MAX_BID);
        beforeEachAnswer(container, [() => reportBid(container, BID)]);
        const bids = spyOnBids(container);

        await place(counterBid(BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, NEXT_BID], NEXT_BID]);
    });

    it("Shouldn't bid against another account of ours that holds the auction", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        const reservations = { [AUCTION_ID]: BID };
        await container
            .get(ACCOUNT_REPOSITORY)
            .save(Account.sync({ id: OTHER_ACCOUNT_ID, name: "Jane Doe", totalAmount: BID, reservations }));
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID], NOTHING_RESERVED]);
    });

    it("Shouldn't bid again when the participation of a counter-bid ended meanwhile", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        const bids = spyOnBids(container);

        await place(counterBid(BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID], NOTHING_RESERVED]);
    });

    describe("Logging", () => {
        it("Should log each refusal once, with the next bid", async () => {
            container = await contestedAuction({ rivalBids: [BID, NEXT_BID] });

            await place(openingBid(BID, MAX_BID));

            expect(entries(BIDDING_LOG_EVENTS.BID_REJECTED).map(({ fields }) => fields)).toEqual([
                expect.objectContaining({ bidValue: BID, nextBid: NEXT_BID }),
                expect.objectContaining({ bidValue: NEXT_BID, nextBid: THIRD_BID }),
            ]);
        });

        it("Should log that it left because the next bid is above the max", async () => {
            container = await contestedAuction({ rivalBids: [BID] });

            await place(openingBid(BID, BID));

            expect(entries(BIDDING_LOG_EVENTS.AUCTION_LEFT).map(({ fields }) => fields)).toEqual([
                { depositId: AUCTION_ID, reason: ABOVE_MAX, nextBid: NEXT_BID, maxBid: BID },
            ]);
        });

        it("Should tell every try and refusal, and why it left, when the auction finishes", async () => {
            container = await contestedAuction({ rivalBids: [BID, NEXT_BID] });
            const auction = { auctionId: AUCTION_ID, accountId: ACCOUNT_ID, itemName: "M4A4", maxBid: MAX_BID };
            container.get(AUCTION_JOURNAL).approved(auction);

            await place(openingBid(BID, MAX_BID));

            expect(entries(BIDDING_LOG_EVENTS.AUCTION_FINISHED)[0]?.fields).toMatchObject({
                outcome: "left",
                leftReason: ABOVE_MAX,
                bids: { count: 2, values: [BID, NEXT_BID], placed: 0, rejected: 2, failed: 0 },
            });
        });

        it.each([
            ["bids again", MAX_BID],
            ["leaves", BID],
        ])("Shouldn't end as a failed command when it %s", async (_, maxBid) => {
            container = await contestedAuction({ rivalBids: [BID] });

            await container.get(COMMAND_DISPATCHER).dispatch(openingBid(BID, maxBid), {});

            expect(entries(PACKAGES_LOG_EVENTS.COMMAND_FAILED)).toEqual([]);
        });
    });
});
