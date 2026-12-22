import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import {
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    EVENT_BUS,
    EVENT_LISTENER,
} from "@/packages/external/di/packages.identifiers";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { EndParticipationsCommand } from "@/contexts/trading/bidding/application/end-auction-participation/end-participations.command";
import { OnPurchaseEndedSettleReservation } from "@/contexts/trading/bidding/application/settle-reservation/on-purchase-ended-settle-reservation";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { ParticipationEnding } from "@/contexts/trading/bidding/domain/auction-participation/participation-ending";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_PARTICIPATION_REPO,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";

const ACCOUNT_ID = 1;
const DEPOSIT_ID = 371099764;
const UNKNOWN_DEPOSIT_ID = 5;
const TOTAL = 10_000;
const PRICE = 499;

const purchaseEnded = (outcome: PurchaseOutcome, depositId = DEPOSIT_ID, accountId = ACCOUNT_ID) =>
    new PurchaseEndedEvent({
        accountId,
        purchaseId: 31400512,
        depositId,
        marketHashName: "AWP | Asiimov (Field-Tested)",
        valueCents: PRICE,
        recommendedCents: null,
        wearFloat: null,
        outcome,
        boughtAt: null,
        endedAt: null,
    });
const settle = async (event: PurchaseEndedEvent): Promise<void> => {
    const listeners = await container.getAllAsync(ASYNC_EVENT_LISTENER);
    const settling = listeners.filter((listener) => listener instanceof OnPurchaseEndedSettleReservation);
    await Promise.all(settling.map((listener) => listener.on(event)));
};
const balance = () => ({
    total: account.getTotalAmount(),
    reserved: account.getReservedAmount(),
    available: account.getAvailableAmount(),
});

let container: Container;
let account: Account;

describe("SettleReservationCommandHandler", () => {
    beforeEach(async () => {
        container = testContainer();
        account = Account.sync({ id: ACCOUNT_ID, name: "John Doe", totalAmount: TOTAL });
        account.reserveFor(DEPOSIT_ID, PRICE);
        await container.get(ACCOUNT_REPOSITORY).save(account);
    });

    it("Should spend the reservation of a completed purchase", async () => {
        await settle(purchaseEnded(PurchaseOutcome.COMPLETED));

        expect(balance()).toEqual({ total: TOTAL - PRICE, reserved: 0, available: TOTAL - PRICE });
    });

    it("Should give the reservation of a cancelled purchase back", async () => {
        await settle(purchaseEnded(PurchaseOutcome.CANCELLED));

        expect(balance()).toEqual({ total: TOTAL, reserved: 0, available: TOTAL });
    });

    it.each([PurchaseOutcome.COMPLETED, PurchaseOutcome.CANCELLED])(
        "Should change nothing without a reservation, when it is %s",
        async (outcome) => {
            const before = balance();

            await settle(purchaseEnded(outcome, UNKNOWN_DEPOSIT_ID));
            await settle(purchaseEnded(outcome, DEPOSIT_ID, UNKNOWN_DEPOSIT_ID));

            expect(balance()).toEqual(before);
        },
    );

    it("Should settle a purchase only once", async () => {
        await settle(purchaseEnded(PurchaseOutcome.COMPLETED));

        await settle(purchaseEnded(PurchaseOutcome.COMPLETED));

        expect(balance().total).toBe(TOTAL - PRICE);
    });

    it("Should log what it settled", async () => {
        await settle(purchaseEnded(PurchaseOutcome.COMPLETED));

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.RESERVATION_SETTLED)[0]?.fields).toMatchObject({
            depositId: DEPOSIT_ID,
            accountId: ACCOUNT_ID,
            outcome: PurchaseOutcome.COMPLETED,
            availableBalance: TOTAL - PRICE,
        });
    });

    it.each([
        { ending: ParticipationEnding.CLOSED, reserved: 0 },
        { ending: ParticipationEnding.WON, reserved: PRICE },
    ])("Should keep $reserved reserved when the auction ended before its time as $ending", async (ended) => {
        await container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation({ auctionId: DEPOSIT_ID }));
        container.get(EVENT_BUS).addSubscribers(await container.getAllAsync(EVENT_LISTENER));

        await container.get(COMMAND_BUS).dispatch(new EndParticipationsCommand([DEPOSIT_ID], ended.ending));

        expect(balance().reserved).toBe(ended.reserved);
    });
});
