import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS, COMMAND_DISPATCHER, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    AUCTION_PARTICIPATION_REPO,
    WANTED_ITEM_REPOSITORY,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { AuctionId } from "@/contexts/trading/bidding/domain/auction-participation/auction-id";
import { BidIncrementer } from "@/contexts/trading/bidding/domain/bid-incrementer";
import { buildWantedItem } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import { maxForPercentage } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { evaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/__mocks__/evaluate-item.command.mock";
import { EvaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/evaluate-item.command";
import type { AuctionUpdate } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/auction-update";

const AUCTION_UPDATE = "auction_update";
const BIDDER_BALANCE = 10_000;
const BIDDER_NAME = "John Doe";
const MAX_FOR = "5";
const OTHER_BIDDER_ID = 90_000_011;
const OUTBID_WITHIN_MAX = 3700;
const OUTBID_ABOVE_MAX = 3990;
const NOTHING_RESERVED = 0;
const ENDS_AT = 1_792_853_449;
const ACTIVE_AUCTION_ID = 11204;
const { accountId, itemName, price, referencePrice, aboveRecommendedPercentage } = evaluateItemCommand();
const itemId = ACTIVE_AUCTION_ID;
const evaluateActiveAuction = (): EvaluateItemCommand =>
    new EvaluateItemCommand({
        itemId,
        accountId,
        itemName,
        price,
        referencePrice,
        aboveRecommendedPercentage,
        inAuction: true,
    });

const auctionUpdateOf = (highestBid: number): AuctionUpdate => [
    {
        id: itemId,
        above_recommended_price: 0,
        auction_highest_bid: highestBid,
        auction_highest_bidder: OTHER_BIDDER_ID,
        auction_number_of_bids: 2,
        auction_ends_at: ENDS_AT,
    },
];

const bidOnApprovedItem = async (container: Container): Promise<void> => {
    await container
        .get(ACCOUNT_REPOSITORY)
        .save(Account.sync({ id: accountId, name: BIDDER_NAME, totalAmount: BIDDER_BALANCE }));
    await container
        .get(WANTED_ITEM_REPOSITORY)
        .save(buildWantedItem({ accountId, name: itemName, maxFor: maxForPercentage(MAX_FOR) }));
    await (await container.getAsync(COMMAND_BUS)).dispatch(evaluateActiveAuction());
};

const receiveOutbid = async (container: Container, highestBid: number): Promise<void> => {
    const wsOnSpy = jest.spyOn(await container.getAsync(CSG_WS_CLIENT), "on");
    const dispatchSpy = jest.spyOn(await container.getAsync(COMMAND_DISPATCHER), "dispatch");
    await new Bootstrap(container).run();
    await bidOnApprovedItem(container);
    const [, onAuctionUpdate] = wsOnSpy.mock.calls.find(([event]) => event === AUCTION_UPDATE) ?? [];
    onAuctionUpdate?.(auctionUpdateOf(highestBid));
    await Promise.all(dispatchSpy.mock.results.map(({ value }) => value));
};

let container: Container;

describe("Bootstrap counter-bid", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should counter-bid when another bidder outbids the bot within the max bid", async () => {
        const placeBidSpy = jest.spyOn(await container.getAsync(AUCTION_GATEWAY), "placeBid");

        await receiveOutbid(container, OUTBID_WITHIN_MAX);

        expect(placeBidSpy).toHaveBeenLastCalledWith(itemId, BidIncrementer.nextFor(OUTBID_WITHIN_MAX));
    });

    it("Should leave the auction when the next bid would pass the max bid", async () => {
        await receiveOutbid(container, OUTBID_ABOVE_MAX);

        const participation = await container.get(AUCTION_PARTICIPATION_REPO).findByAuctionId(new AuctionId(itemId));
        expect(participation).toBeUndefined();
    });

    it("Should refund the bot's reservation when another bidder outbids it", async () => {
        await receiveOutbid(container, OUTBID_ABOVE_MAX);

        const account = await container.get(ACCOUNT_REPOSITORY).findById(new AccountId(accountId));
        expect(account?.getReservedAmount()).toBe(NOTHING_RESERVED);
    });

    it("Should log the outbid and the counter-bid it answers with", async () => {
        await receiveOutbid(container, OUTBID_WITHIN_MAX);

        expect([
            logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_OUTBID)[0]?.fields,
            logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_COUNTER_BID)[0]?.fields,
        ]).toEqual([
            expect.objectContaining({ depositId: itemId, rivalBid: OUTBID_WITHIN_MAX, bidderId: OTHER_BIDDER_ID }),
            expect.objectContaining({ depositId: itemId, rivalBid: OUTBID_WITHIN_MAX }),
        ]);
    });

    it("Should finish the auction's wide event as left, with the rival bid that drove it out", async () => {
        await receiveOutbid(container, OUTBID_ABOVE_MAX);

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_FINISHED)[0]?.fields).toMatchObject({
            depositId: itemId,
            outcome: "left",
            rivalBids: [expect.objectContaining({ value: OUTBID_ABOVE_MAX, bidderId: OTHER_BIDDER_ID })],
        });
    });
});
