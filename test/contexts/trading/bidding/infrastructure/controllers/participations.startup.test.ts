import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { SweepParticipationsCommand } from "@/contexts/trading/bidding/application/end-auction-participation/sweep-participations.command";
import { ResumeParticipationsCommand } from "@/contexts/trading/bidding/application/resume-participations/resume-participations.command";
import { BIDDING_TIMER, PARTICIPATIONS_STARTUP } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ParticipationsStartup } from "@/contexts/trading/bidding/infrastructure/controllers/participations.startup";

const ACCOUNT_ID = 1;
const FAILURE = "csgoempire is down";
const { SWEEP_INTERVAL_MS, RETRY_DELAY_MS, MAX_ATTEMPTS } = ParticipationsStartup;

const timer = () => container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
const busThat = (settle: () => Promise<void>) =>
    jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockImplementation(settle);
const start = () => container.get(PARTICIPATIONS_STARTUP).start(ACCOUNT_ID);
const runNext = async () => {
    timer().runNext();
    await Bun.sleep(0);
};
const resumesIn = (calls: unknown[][]) =>
    calls.filter(([command]) => command instanceof ResumeParticipationsCommand).length;

let container: Container;

describe("ParticipationsStartup", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should resume the participations at once and sweep them later", async () => {
        const dispatchSpy = busThat(() => Promise.resolve());

        await start();

        expect(dispatchSpy.mock.calls).toEqual([[new ResumeParticipationsCommand(ACCOUNT_ID)]]);
        expect(timer().delays).toEqual([SWEEP_INTERVAL_MS]);
    });

    it("Should resume again a little later when resuming failed, until it succeeds", async () => {
        const dispatchSpy = busThat(() => Promise.resolve()).mockRejectedValueOnce(new Error(FAILURE));

        await start();
        const { delays } = timer();
        await runNext();
        await runNext();

        expect(delays).toEqual([SWEEP_INTERVAL_MS, RETRY_DELAY_MS]);
        expect([resumesIn(dispatchSpy.mock.calls), timer().delays]).toEqual([2, [SWEEP_INTERVAL_MS]]);
    });

    it("Should give up resuming after a few attempts", async () => {
        const dispatchSpy = busThat(() => Promise.reject(new Error(FAILURE)));

        await start();
        await Array.from({ length: MAX_ATTEMPTS * 2 }).reduce<Promise<void>>(
            (previous) => previous.then(runNext),
            Promise.resolve(),
        );

        expect(resumesIn(dispatchSpy.mock.calls)).toBe(MAX_ATTEMPTS);
    });

    it("Should keep sweeping even when a sweep failed", async () => {
        const dispatchSpy = busThat(() => Promise.resolve());
        await start();
        dispatchSpy.mockRejectedValue(new Error(FAILURE));

        timer().runNext();
        timer().runNext();

        const sweeps = dispatchSpy.mock.calls.filter(([command]) => command instanceof SweepParticipationsCommand);
        expect([sweeps.length, timer().delays.at(-1)]).toEqual([2, SWEEP_INTERVAL_MS]);
    });
});
