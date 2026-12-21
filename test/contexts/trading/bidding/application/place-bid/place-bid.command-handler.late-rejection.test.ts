import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    PLACE_BID_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { BidRejectedError } from "@/contexts/trading/bidding/application/place-bid/bid-rejected.error";

const ACCOUNT_ID = 404220;
const AUCTION_ID = 11204;
const BALANCE = 5000;
const OLD_BID = 1111;
const NEWER_BID = 1212;
const MAX_BID = 1300;
const REJECTION = "{}";

const findAccount = async (): Promise<Account> =>
    (await container.get(ACCOUNT_REPOSITORY).findById(new AccountId(ACCOUNT_ID))) as Account;

const outbidAndBidAgainMeanwhile = async (): Promise<never> => {
    const account = await findAccount();
    account.refundFor(AUCTION_ID);
    account.reserveFor(AUCTION_ID, NEWER_BID);
    await container.get(ACCOUNT_REPOSITORY).save(account);
    throw new BidRejectedError(AUCTION_ID, OLD_BID, REJECTION);
};

const rejectOldBidLate = async (): Promise<void> => {
    await container
        .get(ACCOUNT_REPOSITORY)
        .save(Account.sync({ id: ACCOUNT_ID, name: "John Doe", totalAmount: BALANCE }));
    jest.spyOn(container.get(AUCTION_GATEWAY), "placeBid").mockImplementationOnce(outbidAndBidAgainMeanwhile);
    const command = new PlaceBidCommand({
        auctionId: AUCTION_ID,
        accountId: ACCOUNT_ID,
        bidValue: OLD_BID,
        maxBid: MAX_BID,
    });
    await container
        .get(PLACE_BID_HANDLER)
        .handle(command)
        .catch(() => undefined);
};

let container: Container;

describe("PlaceBidCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("When an old bid is rejected after a newer bid on the same auction", () => {
        it("Should keep the newer bid's reservation", async () => {
            await rejectOldBidLate();

            expect((await findAccount()).getReservedAmount()).toBe(NEWER_BID);
        });
    });
});
