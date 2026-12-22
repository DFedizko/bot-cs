import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS, EVENT_BUS, EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { TrackAuctionUpdateCommand } from "@/contexts/trading/bidding/application/track-auction-update/track-auction-update.command";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AuctionId } from "@/contexts/trading/bidding/domain/auction-participation/auction-id";
import type { PlaceBid } from "@/contexts/trading/bidding/infrastructure/http/csgoempire/place-bid";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_PARTICIPATION_REPO,
    CSGOEMPIRE_AUCTION_HTTP,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import {
    CsgoempireAuctionHttpFakeAdapter,
    type PlaceBidScenario,
} from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-auction.http.fake-adapter";

type Contest = PlaceBidScenario & { balance?: number };
type Meanwhile = () => Promise<void>;

export const ACCOUNT_ID = 404220;
export const RIVAL_ID = 777;
export const AUCTION_ID = 11204;
export const BALANCE = 5000;
export const LIVE_END_MS = START_OF_TEST_MS + 180_000;

export const contestedAuction = async ({ balance = BALANCE, ...scenario }: Contest = {}): Promise<Container> => {
    const container = testContainer();
    container
        .rebind(CSGOEMPIRE_AUCTION_HTTP)
        .toConstantValue(new CsgoempireAuctionHttpFakeAdapter(undefined, { userId: ACCOUNT_ID, ...scenario }));
    container.get(EVENT_BUS).addSubscribers(container.getAll(EVENT_LISTENER));
    await container
        .get(ACCOUNT_REPOSITORY)
        .save(Account.sync({ id: ACCOUNT_ID, name: "John Doe", totalAmount: balance }));
    return container;
};

export const openingBid = (bidValue: number, maxBid: number) =>
    new PlaceBidCommand({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, bidValue, maxBid });

export const counterBid = (bidValue: number) =>
    new PlaceBidCommand({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, bidValue });

export const reportBid = (container: Container, value: number, bidderId = RIVAL_ID): Promise<void> =>
    container.get(COMMAND_BUS).dispatch(
        new TrackAuctionUpdateCommand({
            auctionId: AUCTION_ID,
            accountId: ACCOUNT_ID,
            bidderId,
            value,
            endsAt: LIVE_END_MS,
        }),
    );

export const beforeEachAnswer = (container: Container, meanwhile: Meanwhile[]): void => {
    const http = container.get(CSGOEMPIRE_AUCTION_HTTP);
    const placeBid = http.placeBid.bind(http);
    const pending = [...meanwhile];
    jest.spyOn(http, "placeBid").mockImplementation(async (request: PlaceBid.Request) => {
        const [answer] = await Promise.allSettled([placeBid(request)]);
        await pending.shift()?.();
        if (answer.status === "rejected") throw answer.reason;
        return answer.value;
    });
};

export const spyOnBids = (container: Container) => {
    const spy = jest.spyOn(container.get(CSGOEMPIRE_AUCTION_HTTP), "placeBid");
    return () => spy.mock.calls.map(([{ bid_value }]) => bid_value);
};

export const reservedCoins = async (container: Container): Promise<number | undefined> =>
    (await container.get(ACCOUNT_REPOSITORY).findById(new AccountId(ACCOUNT_ID)))?.getReservedAmount();

export const participationIn = (container: Container) =>
    container.get(AUCTION_PARTICIPATION_REPO).findByAuctionId(new AuctionId(AUCTION_ID));
