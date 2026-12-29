import type { Container } from "inversify";
import { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { BidPlacedEvent } from "@/contexts/trading/bidding/application/place-bid/bid-placed.event";
import { testContainer } from "@/__builders__/test-container.builder";
import { EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    PARTICIPATION_REPO_DAO_IMPL,
    PLACE_BID_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { AccountNotFoundError } from "@/contexts/trading/bidding/domain/account/errors/account-not-found.error";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { ReservationAlreadyExistsError } from "@/contexts/trading/bidding/domain/account/errors/reservation-already-exists.error";
import { BidRejectedError } from "@/contexts/trading/bidding/application/place-bid/bid-rejected.error";

const ACCOUNT_ID = 900004;
const AUCTION_ID = 11204;
const UNKNOWN_AUCTION_ID = 999999;
const BALANCE = 500;
const BID_VALUE = 230;
const MAX_BID = 250;
const LATER_HIGHEST_BID = 240;

const bidCommand = (auctionId = AUCTION_ID) =>
    new PlaceBidCommand({ auctionId, accountId: ACCOUNT_ID, bidValue: BID_VALUE, maxBid: MAX_BID });

const withAccount = async (): Promise<void> => {
    await container
        .get(ACCOUNT_REPOSITORY)
        .save(Account.sync({ id: ACCOUNT_ID, name: "John Doe", totalAmount: BALANCE }));
};

const findAccount = async (): Promise<Account> =>
    (await container.get(ACCOUNT_REPOSITORY).findById(new AccountId(ACCOUNT_ID))) as Account;

const FAR_FUTURE_MS = Date.parse("2100-01-01T00:00:00Z");
const AUCTION_EXTENDED_MS = START_OF_TEST_MS + 1;
const UNKNOWN_END = new Date(0);
const UNREADABLE_END = new Date(Number.NaN);
const WRITE_FAILURE = new Error("database is locked");

const endOfTheParticipation = async () => {
    const participation = await container.get(AUCTION_PARTICIPATION_REPO).findByAuctionId(new AccountId(AUCTION_ID));
    return participation?.toPrimitives().endsAt;
};

let container: Container;

beforeEach(() => {
    container = testContainer();
});

describe("PlaceBidCommandHandler", () => {
    it("Should place a bid and publish bid placed event", async () => {
        const accountRepository = container.get(ACCOUNT_REPOSITORY);
        const auctionParticipationRepo = container.get(AUCTION_PARTICIPATION_REPO);
        await accountRepository.save(Account.sync({ id: 1, name: "John Doe", totalAmount: 227 }));
        const auctionParticipationSaveSpy = jest.spyOn(auctionParticipationRepo, "save");
        const placeBidSpy = jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid");
        const publishEventSpy = jest.spyOn(container.get(EVENT_BUS), "publish");
        const placeBidCommand = new PlaceBidCommand({ auctionId: 11204, accountId: 1, bidValue: 227, maxBid: 230 });

        await container.get(PLACE_BID_HANDLER).handle(placeBidCommand);

        const auctionParticipation = await auctionParticipationRepo.findByAuctionId(
            new AccountId(placeBidCommand.auctionId),
        );
        const account = (await accountRepository.findById(new AccountId(1))) as Account;
        const [[event]] = publishEventSpy.mock.calls[0];
        expect(placeBidSpy).toHaveBeenCalledTimes(1);
        expect(placeBidSpy).toHaveBeenCalledWith(11204, 227);
        expect(auctionParticipationSaveSpy).toHaveBeenCalledTimes(1);
        const [auction] = await container.get(AUCTION_GATEWAY).getActiveAuctions();
        expect(auctionParticipation?.toPrimitives()).toEqual({
            auctionId: placeBidCommand.auctionId,
            accountId: placeBidCommand.accountId,
            maxBid: 230,
            endsAt: Math.max(auction!.endsAt.getTime(), START_OF_TEST_MS),
        });
        expect(account.getTotalAmount()).toBe(227);
        expect(account.getReservedAmount()).toBe(227);
        expect(account.getAvailableAmount()).toBe(0);
        expect(publishEventSpy).toHaveBeenCalledTimes(1);
        expect(event.name).toBe(BidPlacedEvent.EVENT_NAME);
        expect(event.payload).toMatchObject({ auctionId: 11204, accountId: 1, bidValue: 227, bidderId: 303119 });
    });
    it("Should announce the bid it sent, whatever the auction's highest bid reads", async () => {
        await withAccount();
        const gateway = container.get(AUCTION_GATEWAY);
        const [auction] = await gateway.getActiveAuctions();
        jest.spyOn(gateway, "placeBid").mockResolvedValue({ ...auction!, highestBid: LATER_HIGHEST_BID });
        const publishEventSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await container.get(PLACE_BID_HANDLER).handle(bidCommand());

        expect(publishEventSpy.mock.calls[0]?.[0][0]?.payload).toMatchObject({ bidValue: BID_VALUE });
    });

    it("Should log that the account joined the auction on its first bid, with its max bid", async () => {
        await withAccount();

        await container.get(PLACE_BID_HANDLER).handle(bidCommand());

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_JOINED)).toEqual([
            {
                level: "info",
                event: BIDDING_LOG_EVENTS.AUCTION_JOINED,
                fields: expect.objectContaining({ depositId: AUCTION_ID, bidValue: BID_VALUE, maxBid: MAX_BID }),
            },
        ]);
    });

    it("Shouldn't create another auction participation when placing a bid, and it's already there", async () => {
        const auctionParticipationRepo = container.get(AUCTION_PARTICIPATION_REPO);
        const auctionParticipationSaveSpy = jest.spyOn(auctionParticipationRepo, "save");
        const placeBidCommand = new PlaceBidCommand({ auctionId: 11204, accountId: 1, bidValue: 227, maxBid: 230 });
        await container.get(ACCOUNT_REPOSITORY).save(Account.sync({ id: 1, name: "John Doe", totalAmount: 227 }));
        await auctionParticipationRepo.save(
            buildParticipation({
                auctionId: placeBidCommand.auctionId,
                maxBid: placeBidCommand.maxBid,
                endsAt: FAR_FUTURE_MS,
            }),
        );

        await container.get(PLACE_BID_HANDLER).handle(placeBidCommand);

        expect(auctionParticipationSaveSpy).toHaveBeenCalledTimes(1);
    });
    it("Should follow the end of the auction a counter-bid extended", async () => {
        await withAccount();
        await container
            .get(AUCTION_PARTICIPATION_REPO)
            .save(buildParticipation({ auctionId: AUCTION_ID, endsAt: START_OF_TEST_MS }));
        const gateway = container.get(AUCTION_GATEWAY);
        const [auction] = await gateway.getActiveAuctions();
        const extended = { ...auction!, endsAt: new Date(AUCTION_EXTENDED_MS) };
        jest.spyOn(gateway, "placeBid").mockResolvedValue(extended);

        await container.get(PLACE_BID_HANDLER).handle(bidCommand());

        expect(await endOfTheParticipation()).toBe(AUCTION_EXTENDED_MS);
    });
    it.each([UNKNOWN_END, UNREADABLE_END])(
        "Should take an auction it just bid on as live, told of %p",
        async (endsAt) => {
            await withAccount();
            const gateway = container.get(AUCTION_GATEWAY);
            const [auction] = await gateway.getActiveAuctions();
            jest.spyOn(gateway, "placeBid").mockResolvedValue({ ...auction!, endsAt });

            await container.get(PLACE_BID_HANDLER).handle(bidCommand());

            expect(await endOfTheParticipation()).toBe(START_OF_TEST_MS);
        },
    );
    it("Should still announce a bid csgoempire took, and log it, when its participation can't be stored", async () => {
        await withAccount();
        jest.spyOn(container.get(PARTICIPATION_REPO_DAO_IMPL), "save").mockRejectedValue(WRITE_FAILURE);
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await container.get(PLACE_BID_HANDLER).handle(bidCommand());

        const failures = logged(container).entriesOf(BIDDING_LOG_EVENTS.PARTICIPATION_UNSAVED);
        expect(publishSpy.mock.calls[0]?.[0][0]).toBeInstanceOf(BidPlacedEvent);
        expect([failures.length, await endOfTheParticipation()]).toEqual([1, expect.any(Number)]);
    });
    it("Shouldn't place a bid and log if the account hasn't sufficient balance", async () => {
        const accountRepository = container.get(ACCOUNT_REPOSITORY);
        await accountRepository.save(Account.sync({ id: 1, name: "John Doe", totalAmount: 9999 }));
        const placeBidSpy = jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid");
        const publishEventSpy = jest.spyOn(container.get(EVENT_BUS), "publish");
        const placeBidCommand = new PlaceBidCommand({ auctionId: 11204, accountId: 1, bidValue: 10000, maxBid: 10100 });

        await container.get(PLACE_BID_HANDLER).handle(placeBidCommand);

        const auctionParticipation = await container
            .get(AUCTION_PARTICIPATION_REPO)
            .findByAuctionId(new AccountId(placeBidCommand.auctionId));
        const account = (await accountRepository.findById(new AccountId(1))) as Account;
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_UNAFFORDABLE)).toEqual([
            {
                level: "warn",
                event: BIDDING_LOG_EVENTS.BID_UNAFFORDABLE,
                fields: { depositId: 11204, bidValue: 10000, availableBalance: 9999 },
            },
        ]);
        expect(placeBidSpy).not.toHaveBeenCalled();
        expect(publishEventSpy).not.toHaveBeenCalled();
        expect(auctionParticipation).toBe(undefined);
        expect(account.getTotalAmount()).toBe(9999);
        expect(account.getReservedAmount()).toBe(0);
        expect(account.getAvailableAmount()).toBe(9999);
    });
    it("Should note in the auction journal a bid the balance doesn't cover", async () => {
        const [auctionId, bidValue] = [11204, 10_000];
        const available = bidValue - 1;
        await container.get(ACCOUNT_REPOSITORY).save(Account.sync({ id: 1, name: "John Doe", totalAmount: available }));
        const unaffordable = jest.spyOn(container.get(AUCTION_JOURNAL), "unaffordable");

        await container
            .get(PLACE_BID_HANDLER)
            .handle(new PlaceBidCommand({ auctionId, accountId: 1, bidValue, maxBid: bidValue }));

        expect(unaffordable).toHaveBeenCalledWith({ auctionId, value: bidValue, available });
    });

    it("Should throw an error when account not found by the id", async () => {
        const handler = container.get(PLACE_BID_HANDLER);
        const placeBidCommand = new PlaceBidCommand({ auctionId: 11204, accountId: 1, bidValue: 227, maxBid: 231 });

        await expect(handler.handle(placeBidCommand)).rejects.toThrow(AccountNotFoundError);
    });
    it("Shouldn't call the gateway when a dispatch a second command for an auction that's already reserved", async () => {
        await container.get(ACCOUNT_REPOSITORY).save(Account.sync({ id: 1, name: "John Doe", totalAmount: 459 }));
        const placeBidSpy = jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid");
        const handler = container.get(PLACE_BID_HANDLER);
        const placeBidCommand = new PlaceBidCommand({ auctionId: 11204, accountId: 1, bidValue: 227, maxBid: 230 });
        await handler.handle(placeBidCommand);

        await expect(handler.handle(placeBidCommand)).rejects.toThrow(ReservationAlreadyExistsError);

        expect(placeBidSpy).toHaveBeenCalledTimes(1);
    });

    describe("When CSGOEmpire rejects the bid", () => {
        it("Should refund the reservation", async () => {
            await withAccount();

            await expect(container.get(PLACE_BID_HANDLER).handle(bidCommand(UNKNOWN_AUCTION_ID))).rejects.toThrow(
                BidRejectedError,
            );

            const account = await findAccount();
            expect(account.getReservedAmount()).toBe(0);
            expect(account.getAvailableAmount()).toBe(BALANCE);
        });

        it("Shouldn't create an auction participation", async () => {
            await withAccount();

            await expect(container.get(PLACE_BID_HANDLER).handle(bidCommand(UNKNOWN_AUCTION_ID))).rejects.toThrow(
                BidRejectedError,
            );

            const participation = await container
                .get(AUCTION_PARTICIPATION_REPO)
                .findByAuctionId(new AccountId(UNKNOWN_AUCTION_ID));
            expect(participation).toBe(undefined);
        });
    });

    it("Should keep the reservation when a step after the placed bid fails", async () => {
        await withAccount();
        jest.spyOn(container.get(EVENT_BUS), "publish").mockRejectedValue(new Error());

        await expect(container.get(PLACE_BID_HANDLER).handle(bidCommand())).rejects.toThrow(Error);

        expect((await findAccount()).getReservedAmount()).toBe(BID_VALUE);
    });
});
