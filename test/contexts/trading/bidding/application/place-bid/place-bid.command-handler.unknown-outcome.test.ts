import type { Container } from "inversify";
import { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { testContainer } from "@/__builders__/test-container.builder";
import { EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    PLACE_BID_HANDLER,
    AUCTION_JOURNAL,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { BidOutcomeUnknownError } from "@/contexts/trading/bidding/application/place-bid/bid-outcome-unknown.error";
import {
    CsgoempireAuctionHttpFakeAdapter,
    type PlaceBidFailure,
} from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-auction.http.fake-adapter";
import { CSGOEMPIRE_AUCTION_HTTP } from "@/contexts/trading/bidding/external/di/bidding.identifiers";

const ACCOUNT_ID = 404220;
const AUCTION_ID = 11204;
const BALANCE = 500;
const BID_VALUE = 230;
const MAX_BID = 250;

const bidCommand = (auctionId = AUCTION_ID) =>
    new PlaceBidCommand({ auctionId, accountId: ACCOUNT_ID, bidValue: BID_VALUE, maxBid: MAX_BID });

const withAccount = async (): Promise<void> => {
    await container
        .get(ACCOUNT_REPOSITORY)
        .save(Account.sync({ id: ACCOUNT_ID, name: "John Doe", totalAmount: BALANCE }));
};

const failingWith = (bidFailure: PlaceBidFailure): void => {
    container
        .rebind(CSGOEMPIRE_AUCTION_HTTP)
        .toConstantValue(new CsgoempireAuctionHttpFakeAdapter(undefined, { userId: ACCOUNT_ID, bidFailure }));
};

const findAccount = async (): Promise<Account> =>
    (await container.get(ACCOUNT_REPOSITORY).findById(new AccountId(ACCOUNT_ID))) as Account;

let container: Container;

beforeEach(() => {
    container = testContainer();
});

describe("PlaceBidCommandHandler", () => {
    describe("When the outcome of the bid is unknown", () => {
        it("Should keep the reservation when the bid went through", async () => {
            failingWith("lost-response");
            await withAccount();

            await container.get(PLACE_BID_HANDLER).handle(bidCommand());

            const account = await findAccount();
            expect(account.getReservedAmount()).toBe(BID_VALUE);
            expect(account.getAvailableAmount()).toBe(BALANCE - BID_VALUE);
        });

        it("Should publish the bid placed event when the bid went through", async () => {
            failingWith("lost-response");
            await withAccount();
            const publishEventSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

            await container.get(PLACE_BID_HANDLER).handle(bidCommand());

            const [[event]] = publishEventSpy.mock.calls[0];
            expect(event.payload).toMatchObject({ auctionId: AUCTION_ID, bidValue: BID_VALUE, bidderId: ACCOUNT_ID });
        });

        it("Should tell the auction journal that the bid went through", async () => {
            await withAccount();
            failingWith("lost-response");
            const confirmedSpy = jest.spyOn(container.get(AUCTION_JOURNAL), "confirmed");

            await container.get(PLACE_BID_HANDLER).handle(bidCommand());

            expect(confirmedSpy).toHaveBeenCalledWith(
                expect.objectContaining({ auctionId: AUCTION_ID, value: BID_VALUE, bidderId: ACCOUNT_ID }),
            );
        });

        it("Should log that the bid went through", async () => {
            failingWith("lost-response");
            await withAccount();

            await container.get(PLACE_BID_HANDLER).handle(bidCommand());

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_CONFIRMED)).toEqual([
                {
                    level: "info",
                    event: BIDDING_LOG_EVENTS.BID_CONFIRMED,
                    fields: expect.objectContaining({ depositId: AUCTION_ID, bidValue: BID_VALUE }),
                },
            ]);
        });

        it("Should refund the reservation when the bid isn't there", async () => {
            failingWith("server-error");
            await withAccount();

            await expect(container.get(PLACE_BID_HANDLER).handle(bidCommand())).rejects.toThrow(BidOutcomeUnknownError);

            const account = await findAccount();
            expect(account.getReservedAmount()).toBe(0);
            expect(account.getAvailableAmount()).toBe(BALANCE);
        });

        it("Should log the refund when the bid isn't there", async () => {
            failingWith("server-error");
            await withAccount();

            await expect(container.get(PLACE_BID_HANDLER).handle(bidCommand())).rejects.toThrow(BidOutcomeUnknownError);

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_NOT_PLACED)).toEqual([
                {
                    level: "warn",
                    event: BIDDING_LOG_EVENTS.BID_NOT_PLACED,
                    fields: expect.objectContaining({ depositId: AUCTION_ID, bidValue: BID_VALUE }),
                    error: expect.any(BidOutcomeUnknownError),
                },
            ]);
        });

        it("Should keep the reservation when the bid can't be confirmed", async () => {
            failingWith("server-error");
            await withAccount();
            jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockRejectedValue(new Error());

            await expect(container.get(PLACE_BID_HANDLER).handle(bidCommand())).rejects.toThrow(BidOutcomeUnknownError);

            expect((await findAccount()).getReservedAmount()).toBe(BID_VALUE);
        });

        it("Should log the kept reservation when the bid can't be confirmed", async () => {
            failingWith("server-error");
            await withAccount();
            jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockRejectedValue(new Error());

            await expect(container.get(PLACE_BID_HANDLER).handle(bidCommand())).rejects.toThrow(BidOutcomeUnknownError);

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_UNCONFIRMED)).toEqual([
                {
                    level: "error",
                    event: BIDDING_LOG_EVENTS.BID_UNCONFIRMED,
                    fields: expect.objectContaining({ depositId: AUCTION_ID, bidValue: BID_VALUE }),
                    error: expect.any(BidOutcomeUnknownError),
                },
            ]);
        });
    });
});
