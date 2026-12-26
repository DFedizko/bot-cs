import type { Container } from "inversify";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    AUCTION_PARTICIPATION_REPO,
    BID_RETRIES,
    PLACE_BID_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";
import {
    ACCOUNT_ID,
    AUCTION_ID,
    contestedAuction,
    LIVE_END_MS,
    reservedCoins,
    RIVAL_ID,
    spyOnBids,
} from "./__builders__/contested-auction.builder";

const OTHER_ACCOUNT_ID = 404221;
const BID = 500;
const RIVAL_BID = 510;
const ANSWER = 515;
const MAX_BID = 600;
const SECOND_ATTEMPT = 2;
const DOWN = new Error("csgoempire is down");

const isLedBy = async (bidderId: number): Promise<void> => {
    const [auction] = await container.get(AUCTION_GATEWAY).getActiveAuctions();
    const led = { ...auction!, id: AUCTION_ID, bidderId, highestBid: RIVAL_BID };
    jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue([led]);
};
const tryAgain = (bidValue = BID) =>
    container.get(PLACE_BID_HANDLER).handle(
        new PlaceBidCommand({
            auctionId: AUCTION_ID,
            accountId: ACCOUNT_ID,
            bidValue,
            attempt: SECOND_ATTEMPT,
        }),
    );

let container: Container;

describe("PlaceBidCommandHandler when it tries a postponed bid again", () => {
    beforeEach(async () => {
        container = await contestedAuction();
        await container.get(AUCTION_PARTICIPATION_REPO).save(
            buildParticipation({
                auctionId: AUCTION_ID,
                accountId: ACCOUNT_ID,
                maxBid: MAX_BID,
                endsAt: LIVE_END_MS,
            }),
        );
    });

    it("Should answer the price the auction has now", async () => {
        await isLedBy(RIVAL_ID);
        const bids = spyOnBids(container);

        await tryAgain();

        expect([bids(), await reservedCoins(container)]).toEqual([[ANSWER], ANSWER]);
    });

    it("Should reserve the coins, without bidding, when the refused bid leads after all", async () => {
        await isLedBy(ACCOUNT_ID);
        const bids = spyOnBids(container);

        await tryAgain();

        expect([bids(), await reservedCoins(container)]).toEqual([[], RIVAL_BID]);
    });

    it("Should bid, not reserve, when the look is older than the bid it tries again", async () => {
        await isLedBy(ACCOUNT_ID);
        const bids = spyOnBids(container);

        await tryAgain(RIVAL_BID + 1);

        expect([bids(), await reservedCoins(container)]).toEqual([[ANSWER], ANSWER]);
    });

    it("Should look once for all the bids tried again together", async () => {
        await isLedBy(RIVAL_ID);
        const lookSpy = jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions");
        lookSpy.mockClear();

        await Promise.allSettled([tryAgain(), tryAgain()]);

        expect(lookSpy).toHaveBeenCalledTimes(1);
    });

    it("Shouldn't bid against another account of ours", async () => {
        await container
            .get(ACCOUNT_REPOSITORY)
            .save(Account.sync({ id: OTHER_ACCOUNT_ID, name: "Jane Doe", totalAmount: MAX_BID }));
        await isLedBy(OTHER_ACCOUNT_ID);
        const bids = spyOnBids(container);

        await tryAgain();

        expect([bids(), await reservedCoins(container)]).toEqual([[], 0]);
    });

    it("Shouldn't look or bid when a newer bid of ours holds the auction", async () => {
        const account = (await container.get(ACCOUNT_REPOSITORY).findById(new AccountId(ACCOUNT_ID))) as Account;
        account.reserveFor(AUCTION_ID, ANSWER);
        const lookSpy = jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions");
        const bids = spyOnBids(container);

        await tryAgain();

        expect([lookSpy.mock.calls.length, bids(), await reservedCoins(container)]).toEqual([0, [], ANSWER]);
    });

    it("Should wait again, without bidding, when it can't see the auction", async () => {
        jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockRejectedValue(DOWN);
        const scheduleSpy = jest.spyOn(container.get(BID_RETRIES), "schedule");
        const bids = spyOnBids(container);

        await tryAgain();

        expect(bids()).toEqual([]);
        expect(scheduleSpy.mock.calls.map(([{ attempt }]) => attempt)).toEqual([SECOND_ATTEMPT + 1]);
    });
});
