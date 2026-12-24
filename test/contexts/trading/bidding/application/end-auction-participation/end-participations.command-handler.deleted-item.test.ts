import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import {
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    EVENT_BUS,
    EVENT_LISTENER,
} from "@/packages/external/di/packages.identifiers";
import { type ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { OnPurchaseEndedSettleReservation } from "@/contexts/trading/bidding/application/settle-reservation/on-purchase-ended-settle-reservation";
import { ResynchronizeAccountCommand } from "@/contexts/trading/bidding/application/synchronize-account/resynchronize-account.command";
import { TrackAuctionUpdateCommand } from "@/contexts/trading/bidding/application/track-auction-update/track-auction-update.command";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import {
    ACCOUNT_REPOSITORY,
    ACCOUNT_SNAPSHOT_GATEWAY,
    ACTIVE_TRADES_GATEWAY,
    AUCTION_GATEWAY,
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    BIDDING_CLOCK,
    BIDDING_TIMER,
    CSGOEMPIRE_AUCTION_HTTP,
    DELETED_ITEM_CONTROLLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { placeBidSuccess } from "../../external/http/csgoempire/__mocks__/place-bid.mock";

const MS_PER_SECOND = 1000;
const ACCOUNT_ID = 1;
const RIVAL_ID = 777;
const AUCTION_ID = 371228094;
const NAME = "John Doe";
const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
const BALANCE = 529;
const BID = 92;
const MAX_BID = 1_000;
const UNAFFORDABLE_RIVAL_BID = 600;
const CLOSED_AFTER_MS = 4_000;
const ENDS_AFTER_MS = 120_000;
const JOURNAL_GRACE_MS = 10_000;
const ENDS_AT_MS = START_OF_TEST_MS + ENDS_AFTER_MS;

const bid = async (): Promise<void> => {
    container.get(AUCTION_JOURNAL).approved({
        auctionId: AUCTION_ID,
        accountId: ACCOUNT_ID,
        itemName: ITEM_NAME,
        maxBid: MAX_BID,
    });
    jest.spyOn(container.get(CSGOEMPIRE_AUCTION_HTTP), "placeBid").mockResolvedValue({
        ...placeBidSuccess,
        auction_data: {
            ...placeBidSuccess.auction_data,
            id: AUCTION_ID,
            auction_highest_bid: BID,
            auction_highest_bidder: ACCOUNT_ID,
            auction_ends_at: ENDS_AT_MS / MS_PER_SECOND,
        },
    });
    await container
        .get(COMMAND_BUS)
        .dispatch(
            new PlaceBidCommand({ auctionId: AUCTION_ID, accountId: ACCOUNT_ID, bidValue: BID, maxBid: MAX_BID }),
        );
};
const loseToRival = () =>
    container.get(COMMAND_BUS).dispatch(
        new TrackAuctionUpdateCommand({
            auctionId: AUCTION_ID,
            accountId: ACCOUNT_ID,
            bidderId: RIVAL_ID,
            value: UNAFFORDABLE_RIVAL_BID,
            endsAt: ENDS_AT_MS,
        }),
    );
const deleteItem = async (): Promise<void> => {
    clock().advance(CLOSED_AFTER_MS);
    const onSpy = jest.spyOn(container.get(CSG_WS_CLIENT), "on");
    container.get(DELETED_ITEM_CONTROLLER);
    const [, onDeletedItem] = onSpy.mock.calls.find(([event]) => event === "deleted_item") ?? [];
    onDeletedItem?.([AUCTION_ID]);
    await Bun.sleep(0);
};
const receivePurchase = async (): Promise<void> => {
    const purchase = new PurchaseEndedEvent({
        accountId: ACCOUNT_ID,
        purchaseId: 31400512,
        depositId: AUCTION_ID,
        marketHashName: ITEM_NAME,
        valueCents: BID,
        recommendedCents: null,
        wearFloat: null,
        outcome: PurchaseOutcome.COMPLETED,
        boughtAt: null,
        endedAt: null,
    });
    const listeners = await container.getAllAsync(ASYNC_EVENT_LISTENER);
    const settling = listeners.filter((listener) => listener instanceof OnPurchaseEndedSettleReservation);
    await Promise.all(settling.map((listener) => listener.on(purchase)));
};
const resyncWithoutPurchase = async (): Promise<void> => {
    jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue([]);
    jest.spyOn(container.get(ACTIVE_TRADES_GATEWAY), "getActiveTrades").mockResolvedValue([]);
    const snapshot = { accountId: ACCOUNT_ID, name: NAME, balance: BALANCE };
    jest.spyOn(container.get(ACCOUNT_SNAPSHOT_GATEWAY), "current").mockResolvedValue(snapshot);
    await container.get(COMMAND_BUS).dispatch(new ResynchronizeAccountCommand(ACCOUNT_ID));
};
const reachTheEnd = (): void => {
    clock().advance(ENDS_AFTER_MS + JOURNAL_GRACE_MS);
    const timer = container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
    timer.delays.forEach(() => timer.runNext());
};
const clock = () => container.get(BIDDING_CLOCK) as ClockFakeAdapter;
const balance = async () => {
    const account = await container.get(ACCOUNT_REPOSITORY).findById(new AccountId(ACCOUNT_ID));
    return {
        total: account?.getTotalAmount(),
        reserved: account?.getReservedAmount(),
        available: account?.getAvailableAmount(),
    };
};
const outcomes = () =>
    logged(container)
        .entriesOf(BIDDING_LOG_EVENTS.AUCTION_FINISHED)
        .map(({ fields }) => fields.outcome);

let container: Container;

describe("EndParticipationsCommandHandler, when csgoempire deletes an auction long before its stored end", () => {
    beforeEach(async () => {
        container = testContainer();
        container.get(EVENT_BUS).addSubscribers(await container.getAllAsync(EVENT_LISTENER));
        await container
            .get(ACCOUNT_REPOSITORY)
            .save(Account.sync({ id: ACCOUNT_ID, name: NAME, totalAmount: BALANCE }));
        await bid();
    });

    it("Should keep the bid reserved while the purchase of a won auction is on its way", async () => {
        await deleteItem();

        expect(await balance()).toEqual({ total: BALANCE, reserved: BID, available: BALANCE - BID });
        expect(await container.get(AUCTION_PARTICIPATION_REPO).findAll()).toEqual([]);
    });

    it("Should let the purchase debit the bid only once", async () => {
        await deleteItem();
        await receivePurchase();

        await receivePurchase();

        expect(await balance()).toEqual({ total: BALANCE - BID, reserved: 0, available: BALANCE - BID });
    });

    it("Should leave nothing reserved when a rival wins", async () => {
        await loseToRival();

        await deleteItem();

        expect(await balance()).toEqual({ total: BALANCE, reserved: 0, available: BALANCE });
    });

    it("Should let the next account sync release the bid when the win never becomes a purchase", async () => {
        await deleteItem();
        const { reserved } = await balance();

        await resyncWithoutPurchase();

        expect([reserved, await balance()]).toEqual([BID, { total: BALANCE, reserved: 0, available: BALANCE }]);
    });

    it("Should leave the journal to tell that the account won", async () => {
        await deleteItem();

        reachTheEnd();

        expect(outcomes()).toEqual(["won"]);
    });

    it("Should leave the journal to tell that a rival won", async () => {
        await loseToRival();
        await deleteItem();

        reachTheEnd();

        expect(outcomes()).toEqual(["lost"]);
    });
});
