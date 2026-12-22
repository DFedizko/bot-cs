import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    AUCTION_PARTICIPATION_REPO,
    PARTICIPATION_REPO_DAO_IMPL,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AuctionId } from "@/contexts/trading/bidding/domain/auction-participation/auction-id";
import { BidIncrementer } from "@/contexts/trading/bidding/domain/bid-incrementer";
import {
    buildParticipation,
    PARTICIPATION_ENDS_AT,
} from "@/contexts/trading/bidding/domain/auction-participation/__builders__/participation.builder";
import type { AuctionUpdate } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/auction-update";

const AUCTION_UPDATE = "auction_update";
const AUCTION_ID = 11204;
const OUR_BID = 227;
const RIVAL_BID = 250;
const MAX_BID = 300;
const RIVAL_BID_AT_MAX = MAX_BID;
const RIVAL_ID = 10_005_355;
const BIDDER_NAME = "John Doe";
const BALANCE = 10_000;
const MS_PER_SECOND = 1000;

const rivalBids = (highestBid: number): AuctionUpdate => [
    {
        id: AUCTION_ID,
        above_recommended_price: 0,
        auction_highest_bid: highestBid,
        auction_highest_bidder: RIVAL_ID,
        auction_number_of_bids: 2,
        auction_ends_at: PARTICIPATION_ENDS_AT / MS_PER_SECOND,
    },
];
const until = async (settled: () => Promise<boolean>, turns = 200): Promise<void> => {
    if (turns === 0 || (await settled())) return;
    await Bun.sleep(1);
    return until(settled, turns - 1);
};
const restartLeadingTheAuction = async () => {
    const { accountId } = await container.getAsync(CSG_WS_CLIENT);
    const participation = buildParticipation({ auctionId: AUCTION_ID, accountId, maxBid: MAX_BID });
    await container.get(PARTICIPATION_REPO_DAO_IMPL).save(participation);
    const wsOnSpy = jest.spyOn(await container.getAsync(CSG_WS_CLIENT), "on");
    await new Bootstrap(container).run();
    const account = Account.sync({ id: accountId, name: BIDDER_NAME, totalAmount: BALANCE });
    account.reserveFor(AUCTION_ID, OUR_BID);
    await container.get(ACCOUNT_REPOSITORY).save(account);
    const [, onAuctionUpdate] = wsOnSpy.mock.calls.find(([event]) => event === AUCTION_UPDATE) ?? [];
    return (highestBid: number) => onAuctionUpdate?.(rivalBids(highestBid));
};
const participation = () => container.get(AUCTION_PARTICIPATION_REPO).findByAuctionId(new AuctionId(AUCTION_ID));

let container: Container;

describe("Bootstrap after a restart", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should still counter-bid on an auction it joined before the restart", async () => {
        const receive = await restartLeadingTheAuction();
        const placeBidSpy = jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid");

        receive(RIVAL_BID);
        await until(async () => placeBidSpy.mock.calls.length > 0);

        expect(placeBidSpy.mock.calls).toEqual([[AUCTION_ID, BidIncrementer.nextFor(RIVAL_BID)]]);
    });

    it("Should still respect the max bid it had before the restart", async () => {
        const receive = await restartLeadingTheAuction();
        const placeBidSpy = jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid");

        receive(RIVAL_BID_AT_MAX);
        await until(async () => (await participation()) === undefined);

        expect([placeBidSpy.mock.calls, await participation()]).toEqual([[], undefined]);
    });
});
