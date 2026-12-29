import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { BiddingPause } from "@/contexts/trading/bidding/domain/bidding-pause/bidding-pause";
import { BIDDING_PAUSE_CACHE, BIDDING_PAUSE_DAO } from "@/contexts/trading/bidding/external/di/bidding.identifiers";

const ACCOUNT_ID = 1;
const OTHER_ACCOUNT_ID = 2;
const PAUSED_AT = 1_740_000_000_000;
const DATABASE_FAILURE = "database is locked";

const pauseOf = (accountId = ACCOUNT_ID) =>
    container.get(BIDDING_PAUSE_CACHE).findByAccountId(new AccountId(accountId)).getValue();
const save = (pause: BiddingPause) => container.get(BIDDING_PAUSE_CACHE).save(new AccountId(ACCOUNT_ID), pause);
const breakReading = () =>
    jest.spyOn(container.get(BIDDING_PAUSE_DAO), "findAll").mockRejectedValue(new Error(DATABASE_FAILURE));

let container: Container;

describe("BiddingPauseRepositoryCached", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should serve the pause stored before it loaded, only for its account", async () => {
        await container.get(BIDDING_PAUSE_DAO).upsert({ accountId: ACCOUNT_ID, pausedAt: PAUSED_AT });

        await container.get(BIDDING_PAUSE_CACHE).load();

        expect([pauseOf(), pauseOf(OTHER_ACCOUNT_ID)]).toEqual([
            { paused: true, since: PAUSED_AT },
            { paused: false, since: null },
        ]);
    });

    it("Should store a pause", async () => {
        await save(BiddingPause.startedAt(PAUSED_AT));

        const stored = await container.get(BIDDING_PAUSE_DAO).findAll();

        expect([stored, pauseOf()]).toEqual([
            [{ accountId: ACCOUNT_ID, pausedAt: PAUSED_AT }],
            { paused: true, since: PAUSED_AT },
        ]);
    });

    it("Should forget a pause that ended", async () => {
        await save(BiddingPause.startedAt(PAUSED_AT));

        await save(BiddingPause.none());

        const stored = await container.get(BIDDING_PAUSE_DAO).findAll();
        expect([stored, pauseOf()]).toEqual([[], { paused: false, since: null }]);
    });

    it("Should fail and keep the previous state when a pause can't be stored", async () => {
        jest.spyOn(container.get(BIDDING_PAUSE_DAO), "upsert").mockRejectedValue(new Error(DATABASE_FAILURE));

        const saving = save(BiddingPause.startedAt(PAUSED_AT));

        await expect(saving).rejects.toThrow(DATABASE_FAILURE);
        expect(pauseOf()).toEqual({ paused: false, since: null });
    });

    it("Should fail and stay paused when the end of a pause can't be stored", async () => {
        await save(BiddingPause.startedAt(PAUSED_AT));
        jest.spyOn(container.get(BIDDING_PAUSE_DAO), "delete").mockRejectedValue(new Error(DATABASE_FAILURE));

        const saving = save(BiddingPause.none());

        await expect(saving).rejects.toThrow(DATABASE_FAILURE);
        expect(pauseOf()).toEqual({ paused: true, since: PAUSED_AT });
    });

    describe("When the pauses can't be loaded", () => {
        it("Should hold every account paused and alert", async () => {
            breakReading();

            await container.get(BIDDING_PAUSE_CACHE).load();

            expect([pauseOf(), pauseOf(OTHER_ACCOUNT_ID)]).toEqual([
                { paused: true, since: null },
                { paused: true, since: null },
            ]);
            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.PAUSES_UNREADABLE)).toMatchObject([
                { level: "error", fields: { alert: "bidding" } },
            ]);
        });

        it("Should serve what the user chose since", async () => {
            breakReading();
            await container.get(BIDDING_PAUSE_CACHE).load();

            await save(BiddingPause.none());

            expect([pauseOf(), pauseOf(OTHER_ACCOUNT_ID)]).toEqual([
                { paused: false, since: null },
                { paused: true, since: null },
            ]);
        });
    });
});
