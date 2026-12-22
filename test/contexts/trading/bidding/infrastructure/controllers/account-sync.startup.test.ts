import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS, ENV } from "@/packages/external/di/packages.identifiers";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { ResynchronizeAccountCommand } from "@/contexts/trading/bidding/application/synchronize-account/resynchronize-account.command";
import { ACCOUNT_SYNC_STARTUP, BIDDING_TIMER } from "@/contexts/trading/bidding/external/di/bidding.identifiers";

const ACCOUNT_ID = 1;
const FAILURE = "csgoempire is down";
const FIVE_MINUTES_MS = 300_000;
const CONFIGURED_SECONDS = 120;
const CONFIGURED_MS = 120_000;

const timer = () => container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
const start = () => container.get(ACCOUNT_SYNC_STARTUP).start(ACCOUNT_ID);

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
});
