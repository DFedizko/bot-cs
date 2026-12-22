import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { EVENT_BUS, EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import { BidIncrementer } from "@/contexts/trading/bidding/domain/bid-incrementer";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import type { AuctionDTO } from "@/contexts/trading/bidding/application/place-bid/auction.gateway";
import { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { ResynchronizeAccountCommand } from "@/contexts/trading/bidding/application/synchronize-account/resynchronize-account.command";
import { ResynchronizeAccountCommandHandler } from "@/contexts/trading/bidding/application/synchronize-account/resynchronize-account.command-handler";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import {
    ACCOUNT_REPOSITORY,
    ACCOUNT_SNAPSHOT_GATEWAY,
    ACTIVE_TRADES_GATEWAY,
    AUCTION_GATEWAY,
    AUCTION_PARTICIPATION_REPO,
    PLACE_BID_HANDLER,
    RESYNC_ACCOUNT_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";

const ACCOUNT_ID = 1;
const OTHER_ACCOUNT_ID = 2;
const NAME = "John Doe";
const REAL_BALANCE = 7_500;
const DRIFTED_BALANCE = 9_000;
const AUCTION_ID = 11204;
const BID = 227;
const RIVAL_ID = 777;
const RIVAL_BID = 250;
const { MAX_ATTEMPTS } = ResynchronizeAccountCommandHandler;

const ourBid = (): AuctionDTO => ({
    id: AUCTION_ID,
    highestBid: BID,
    bidderId: ACCOUNT_ID,
    numberOfBids: 1,
    aboveRecommendedPercentage: "0",
    endsAt: new Date(START_OF_TEST_MS + 60_000),
});
const csgHolds = (auctions: AuctionDTO[] = [], accountId = ACCOUNT_ID) => {
    jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue(auctions);
    jest.spyOn(container.get(ACTIVE_TRADES_GATEWAY), "getActiveTrades").mockResolvedValue([]);
    return jest
        .spyOn(container.get(ACCOUNT_SNAPSHOT_GATEWAY), "current")
        .mockResolvedValue({ accountId, name: NAME, balance: REAL_BALANCE });
};
const resync = () => container.get(RESYNC_ACCOUNT_HANDLER).handle(new ResynchronizeAccountCommand(ACCOUNT_ID));
const placeBid = () =>
    container
        .get(PLACE_BID_HANDLER)
        .handle(new PlaceBidCommand({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, bidValue: BID, maxBid: BID }));
const balance = async () => {
    const account = await container.get(ACCOUNT_REPOSITORY).findById(new AccountId(ACCOUNT_ID));
    return { reserved: account?.getReservedAmount(), available: account?.getAvailableAmount() };
};
const entries = (event: string) => logged(container).entriesOf(event);

let container: Container;
let account: Account;

describe("ResynchronizeAccountCommandHandler", () => {
    beforeEach(async () => {
        container = testContainer();
        account = Account.sync({ id: ACCOUNT_ID, name: NAME, totalAmount: DRIFTED_BALANCE });
        await container.get(ACCOUNT_REPOSITORY).save(account);
    });

    it("Should correct a drifted balance and log by how much", async () => {
        csgHolds();

        await resync();

        expect(await balance()).toEqual({ reserved: 0, available: REAL_BALANCE });
        expect(entries(BIDDING_LOG_EVENTS.ACCOUNT_SYNCHRONIZED)[0]?.fields).toMatchObject({
            availableBalance: REAL_BALANCE,
            drift: REAL_BALANCE - DRIFTED_BALANCE,
        });
    });

    it("Should release the reservation of an auction the bot no longer leads", async () => {
        csgHolds();
        account.reserveFor(AUCTION_ID, BID);

        await resync();

        expect(await balance()).toEqual({ reserved: 0, available: REAL_BALANCE });
    });

    it("Should reserve an item once when it is both an auction and a trade", async () => {
        csgHolds([ourBid()]);
        const trade = { itemId: AUCTION_ID, value: BID };
        jest.spyOn(container.get(ACTIVE_TRADES_GATEWAY), "getActiveTrades").mockResolvedValue([trade]);

        await resync();

        expect(await balance()).toEqual({ reserved: BID, available: REAL_BALANCE });
    });

    it("Should read again when a bid was placed while it was reading", async () => {
        const snapshotSpy = csgHolds();
        jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid").mockResolvedValue(ourBid());
        jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockImplementationOnce(async () => {
            await placeBid();
            return [];
        });
        jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue([ourBid()]);

        await resync();

        expect([snapshotSpy.mock.calls.length, await balance()]).toEqual([
            2,
            { reserved: BID, available: REAL_BALANCE },
        ]);
    });

    it("Should leave the account alone, and say so, while a bid is still on its way", async () => {
        const snapshotSpy = csgHolds();
        jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid").mockReturnValue(new Promise(() => {}));
        void placeBid();

        await resync();

        expect(await balance()).toEqual({ reserved: BID, available: DRIFTED_BALANCE - BID });
        expect(snapshotSpy).toHaveBeenCalledTimes(MAX_ATTEMPTS);
        expect(entries(BIDDING_LOG_EVENTS.ACCOUNT_SYNC_POSTPONED)).toHaveLength(1);
    });

    it("Should not drop the reservation of a live auction, whose outbid is about to be answered", async () => {
        csgHolds();
        account.reserveFor(AUCTION_ID, BID);
        await container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation({ auctionId: AUCTION_ID }));

        await resync();

        expect((await balance()).reserved).toBe(BID);
    });

    it("Should answer a rival whose outbid it missed, instead of keeping a stale reservation", async () => {
        csgHolds([{ ...ourBid(), bidderId: RIVAL_ID, highestBid: RIVAL_BID }]);
        account.reserveFor(AUCTION_ID, BID);
        await container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation({ auctionId: AUCTION_ID }));
        container.get(EVENT_BUS).addSubscribers(await container.getAllAsync(EVENT_LISTENER));
        const placeBidSpy = jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid").mockResolvedValue(ourBid());

        await resync();

        expect(placeBidSpy.mock.calls).toEqual([[AUCTION_ID, BidIncrementer.nextFor(RIVAL_BID)]]);
    });

    it("Should ignore the balance of another account", async () => {
        csgHolds([], OTHER_ACCOUNT_ID);

        await resync();

        expect(await balance()).toEqual({ reserved: 0, available: DRIFTED_BALANCE });
        expect(entries(BIDDING_LOG_EVENTS.ACCOUNT_SYNC_IGNORED)[0]?.fields).toEqual({ accountId: ACCOUNT_ID });
    });
});
