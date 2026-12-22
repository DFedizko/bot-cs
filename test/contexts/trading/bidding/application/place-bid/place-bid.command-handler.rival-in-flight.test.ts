import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import type { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import {
    AUCTION_GATEWAY,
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
const MAX_BID = 470;
const NOTHING_RESERVED = 0;

const place = (command: PlaceBidCommand): Promise<void> => container.get(PLACE_BID_HANDLER).handle(command);
const participate = (maxBid = MAX_BID) =>
    container
        .get(AUCTION_PARTICIPATION_REPO)
        .save(buildParticipation({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, maxBid }));
const rivalBid = (value: number) => () => reportBid(container, value);
const nothing = async () => {};
const loseTheAnswer = () => Promise.reject(new Error("socket hang up"));

let container: Container;

describe("PlaceBidCommandHandler when an update reports a rival while the bid is on its way", () => {
    it.each([
        ["an opening bid", openingBid(BID, MAX_BID)],
        ["a counter-bid", counterBid(BID)],
    ])("Should answer once a rival that both the refusal and the update report, on %s", async (_, command) => {
        container = await contestedAuction({ rivalBids: [BID] });
        if (command.maxBid === undefined) await participate();
        beforeEachAnswer(container, [rivalBid(BID)]);
        const bids = spyOnBids(container);

        await place(command);

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, NEXT_BID], NEXT_BID]);
    });

    it("Should ignore the update of a rival it already beat, arriving after the retry", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        const bids = spyOnBids(container);
        await place(openingBid(BID, MAX_BID));

        await reportBid(container, BID);

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, NEXT_BID], NEXT_BID]);
    });

    it("Shouldn't bid when the update of the rival comes after it left", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        const bids = spyOnBids(container);
        await place(openingBid(BID, BID));

        await reportBid(container, BID);

        expect(bids()).toEqual([BID]);
    });

    it("Should counter-bid a rival who outbid the opening bid before its answer came", async () => {
        container = await contestedAuction();
        beforeEachAnswer(container, [rivalBid(NEXT_BID)]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, THIRD_BID], THIRD_BID]);
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_UNTRACKED)).toEqual([]);
    });

    it("Should counter-bid a rival who outbid the retried bid before its answer came", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        beforeEachAnswer(container, [rivalBid(BID), rivalBid(THIRD_BID)]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID));

        expect(bids()).toEqual([BID, NEXT_BID, 469]);
    });

    it("Should leave when the rival who outbid the opening bid went above the max", async () => {
        container = await contestedAuction();
        beforeEachAnswer(container, [rivalBid(NEXT_BID)]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, NEXT_BID));

        expect([bids(), await reservedCoins(container), await participationIn(container)]).toEqual([
            [BID],
            NOTHING_RESERVED,
            undefined,
        ]);
    });

    it("Should answer only the highest rival bid of those reported meanwhile", async () => {
        container = await contestedAuction();
        beforeEachAnswer(container, [() => rivalBid(NEXT_BID)().then(rivalBid(BID))]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID));

        expect(bids()).toEqual([BID, THIRD_BID]);
    });

    it("Shouldn't outbid itself over an update that shows the value it holds", async () => {
        container = await contestedAuction();
        beforeEachAnswer(container, [rivalBid(BID)]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID));

        expect([bids(), await reservedCoins(container)]).toEqual([[BID], BID]);
    });

    it("Should ignore its own bid reported before the answer came", async () => {
        container = await contestedAuction();
        beforeEachAnswer(container, [() => reportBid(container, BID, ACCOUNT_ID)]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID));

        expect(bids()).toEqual([BID]);
    });

    it("Should answer the reported rival when the counter-bid wasn't placed", async () => {
        container = await contestedAuction({ bidFailure: "server-error" });
        await participate();
        beforeEachAnswer(container, [rivalBid(NEXT_BID)]);
        const bids = spyOnBids(container);

        await place(counterBid(BID)).catch(nothing);

        expect(bids()).toEqual([BID, THIRD_BID]);
    });

    it("Should join and answer a rival who outbid an opening bid whose answer never came", async () => {
        container = await contestedAuction();
        beforeEachAnswer(container, [() => rivalBid(NEXT_BID)().then(loseTheAnswer)]);
        jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue([]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID)).catch(nothing);

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, THIRD_BID], THIRD_BID]);
        expect((await participationIn(container))?.getMaxBid()).toBe(MAX_BID);
    });

    it("Should leave when the rival who outbid a bid without an answer went above the max", async () => {
        container = await contestedAuction();
        beforeEachAnswer(container, [() => rivalBid(NEXT_BID)().then(loseTheAnswer)]);
        jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue([]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, NEXT_BID)).catch(nothing);

        expect([bids(), await reservedCoins(container), await participationIn(container)]).toEqual([
            [BID],
            NOTHING_RESERVED,
            undefined,
        ]);
    });

    it("Shouldn't send anything more when no answer came and no rival was reported", async () => {
        container = await contestedAuction();
        beforeEachAnswer(container, [loseTheAnswer]);
        jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue([]);
        const bids = spyOnBids(container);

        await place(openingBid(BID, MAX_BID)).catch(nothing);

        expect([bids(), await participationIn(container)]).toEqual([[BID], undefined]);
    });

    it("Shouldn't bid again after a 429, even with a rival reported", async () => {
        container = await contestedAuction({ bidFailure: "rate-limited" });
        await participate();
        beforeEachAnswer(container, [rivalBid(NEXT_BID)]);
        const bids = spyOnBids(container);

        await place(counterBid(BID)).catch(nothing);

        expect([bids(), await reservedCoins(container)]).toEqual([[BID], NOTHING_RESERVED]);
    });

    it("Shouldn't resend the same value after an unknown outcome over a rival it had already answered", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        await participate();
        beforeEachAnswer(container, [rivalBid(BID), loseTheAnswer]);
        const bids = spyOnBids(container);
        jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue([]);

        await place(counterBid(BID)).catch(nothing);

        expect([bids(), await reservedCoins(container)]).toEqual([[BID, NEXT_BID], NOTHING_RESERVED]);
    });

    it("Should answer the next rival as usual once the bid landed", async () => {
        container = await contestedAuction({ rivalBids: [BID] });
        const bids = spyOnBids(container);
        await place(openingBid(BID, MAX_BID));

        await reportBid(container, THIRD_BID);

        expect(bids()).toEqual([BID, NEXT_BID, 469]);
    });
});
