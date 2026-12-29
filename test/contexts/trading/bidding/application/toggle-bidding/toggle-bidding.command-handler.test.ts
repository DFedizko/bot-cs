import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { BiddingPauseChangedEvent } from "@/contexts/shared-kernel/events/bidding-pause-changed.event";
import { collectAnnounced } from "@/contexts/trading/bidding/__builders__/announced.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { ToggleBiddingCommand } from "@/contexts/trading/bidding/application/toggle-bidding/toggle-bidding.command";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AccountNotFoundError } from "@/contexts/trading/bidding/domain/account/errors/account-not-found.error";
import {
    ACCOUNT_REPOSITORY,
    BIDDING_CLOCK,
    BIDDING_PAUSE_DAO,
    BIDDING_PAUSE_REPOSITORY,
    TOGGLE_BIDDING_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ClockFakeAdapter, START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const ACCOUNT_ID = 1;
const UNKNOWN_ACCOUNT_ID = 2;
const MINUTE = 60_000;
const DATABASE_FAILURE = "database is locked";
const RUNNING = { paused: false, since: null };
const PAUSED = { paused: true, since: START_OF_TEST_MS };

const switchTo = (paused: boolean, accountId = ACCOUNT_ID) =>
    container.get(TOGGLE_BIDDING_HANDLER).handle(new ToggleBiddingCommand({ accountId, paused }));
const pauseOf = (accountId = ACCOUNT_ID) =>
    container.get(BIDDING_PAUSE_REPOSITORY).findByAccountId(new AccountId(accountId)).getValue();
const announced = () => collectAnnounced(container, BiddingPauseChangedEvent.EVENT_NAME);

let container: Container;
let clock: ClockFakeAdapter;

describe("ToggleBiddingCommandHandler", () => {
    beforeEach(async () => {
        clock = new ClockFakeAdapter();
        container = testContainer();
        container.rebind(BIDDING_CLOCK).toConstantValue(clock);
        await container
            .get(ACCOUNT_REPOSITORY)
            .save(Account.sync({ id: ACCOUNT_ID, name: "Sample main", totalAmount: 0 }));
    });

    it("Should pause the account's bidding, announce it and log it", async () => {
        const events = announced();

        await switchTo(true);

        expect(pauseOf()).toEqual(PAUSED);
        expect(events).toEqual([{ accountId: ACCOUNT_ID, ...PAUSED, at: START_OF_TEST_MS }]);
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BIDDING_PAUSED)).toMatchObject([
            { level: "info", fields: { accountId: ACCOUNT_ID } },
        ]);
    });

    it("Should resume the account's bidding, announce it and log it", async () => {
        await switchTo(true);
        clock.advance(MINUTE);
        const events = announced();

        await switchTo(false);

        expect(pauseOf()).toEqual(RUNNING);
        expect(events).toEqual([{ accountId: ACCOUNT_ID, ...RUNNING, at: START_OF_TEST_MS + MINUTE }]);
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BIDDING_RESUMED)).toHaveLength(1);
    });

    it("Should change, announce and log nothing when it is paused twice", async () => {
        await switchTo(true);
        clock.advance(MINUTE);
        const events = announced();

        await switchTo(true);

        expect([pauseOf(), events]).toEqual([PAUSED, []]);
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BIDDING_PAUSED)).toHaveLength(1);
    });

    it("Should change and announce nothing when it is resumed without being paused", async () => {
        const events = announced();

        await switchTo(false);

        expect([pauseOf(), events]).toEqual([RUNNING, []]);
    });

    it("Should fail, keep the previous state and announce nothing when it can't be saved", async () => {
        jest.spyOn(container.get(BIDDING_PAUSE_DAO), "upsert").mockRejectedValue(new Error(DATABASE_FAILURE));
        const events = announced();

        const pausing = switchTo(true);

        await expect(pausing).rejects.toThrow(DATABASE_FAILURE);
        expect([pauseOf(), events]).toEqual([RUNNING, []]);
    });

    it("Should reject an account it doesn't know", async () => {
        const pausing = switchTo(true, UNKNOWN_ACCOUNT_ID);

        await expect(pausing).rejects.toThrow(new AccountNotFoundError(UNKNOWN_ACCOUNT_ID));
    });
});
