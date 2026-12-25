import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS, ENV } from "@/packages/external/di/packages.identifiers";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { ResynchronizeAccountCommand } from "@/contexts/trading/bidding/application/synchronize-account/resynchronize-account.command";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { InitEvent } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/init";
import {
    initAuthenticatedFake,
    initGuestFake,
} from "@/contexts/trading/shared/infrastructure/controllers/__mocks__/init.mock";
import { AccountSyncStartup } from "@/contexts/trading/bidding/infrastructure/controllers/account-sync.startup";
import { ACCOUNT_SYNC_STARTUP, BIDDING_TIMER } from "@/contexts/trading/bidding/external/di/bidding.identifiers";

const ACCOUNT_ID = 1;
const FAILURE = "csgoempire is down";
const FIVE_MINUTES_MS = 300_000;
const CONFIGURED_SECONDS = 120;
const CONFIGURED_MS = 120_000;
const { RECONNECT_REST_MS } = AccountSyncStartup;

const timer = () => container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
const start = () => container.get(ACCOUNT_SYNC_STARTUP).start(ACCOUNT_ID);
const connect = () => {
    const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
    const onSpy = jest.spyOn(container.get(CSG_WS_CLIENT), "on");
    const deferSpy = jest.spyOn(timer(), "defer");
    start();
    const receive = (name: string, payload?: unknown) =>
        onSpy.mock.calls.filter(([event]) => event === name).forEach(([, callback]) => callback(payload));
    return {
        drop: () => receive("disconnect"),
        authenticate: (session: InitEvent = initAuthenticatedFake) => receive("init", session),
        endRest: () => deferSpy.mock.calls.findLast(([, delayMs]) => delayMs === RECONNECT_REST_MS)?.[0](),
        resyncs: () => dispatchSpy.mock.calls.length,
    };
};

let container: Container;

describe("AccountSyncStartup", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should resynchronize every five minutes by default, even after a failure", () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockRejectedValue(new Error(FAILURE));
        start();

        timer().runNext();
        timer().runNext();

        const resync = new ResynchronizeAccountCommand(ACCOUNT_ID);
        expect(dispatchSpy.mock.calls).toEqual([[resync], [resync]]);
        expect(timer().delays.at(-1)).toBe(FIVE_MINUTES_MS);
    });

    it("Should take the interval from the env", () => {
        const env = { ...container.get(ENV), ACCOUNT_SYNC_INTERVAL_SECONDS: CONFIGURED_SECONDS };
        container.rebind(ENV).toConstantValue(env);

        start();

        expect(timer().delays).toEqual([CONFIGURED_MS]);
    });

    describe("When the connection to CSGOEmpire comes back", () => {
        it("Should resynchronize as soon as the session is authenticated again", () => {
            const { drop, authenticate, resyncs } = connect();

            drop();
            authenticate(initGuestFake);
            const asGuest = resyncs();
            authenticate();

            expect([asGuest, resyncs()]).toEqual([0, 1]);
        });

        it("Shouldn't resynchronize for a session that was never lost", () => {
            const { authenticate, resyncs } = connect();

            authenticate();

            expect(resyncs()).toBe(0);
        });

        it("Should resynchronize once more, after a rest, when it dropped several times", () => {
            const { drop, authenticate, endRest, resyncs } = connect();
            [drop, authenticate, drop, authenticate, drop, authenticate].forEach((step) => step());
            const beforeTheRest = resyncs();

            endRest();
            const afterTheRest = resyncs();
            endRest();

            expect([beforeTheRest, afterTheRest, resyncs()]).toEqual([1, 2, 2]);
        });

        it("Should wait for the session when the rest ends while disconnected", () => {
            const { drop, authenticate, endRest, resyncs } = connect();
            [drop, authenticate, drop].forEach((step) => step());

            endRest();
            const whileOffline = resyncs();
            authenticate();

            expect([whileOffline, resyncs()]).toEqual([1, 2]);
        });
    });
});
