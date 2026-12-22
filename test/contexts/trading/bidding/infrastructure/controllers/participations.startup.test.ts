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
const { SWEEP_INTERVAL_MS } = ParticipationsStartup;

const timer = () => container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
const busThat = (settle: () => Promise<void>) =>
    jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockImplementation(settle);
const start = () => container.get(PARTICIPATIONS_STARTUP).start(ACCOUNT_ID);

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

    it("Should keep sweeping, even when resuming and a sweep failed", async () => {
        const dispatchSpy = busThat(() => Promise.reject(new Error(FAILURE)));
        await start();

        timer().runNext();
        timer().runNext();

        const sweeps = dispatchSpy.mock.calls.filter(([command]) => command instanceof SweepParticipationsCommand);
        expect([sweeps.length, timer().delays.at(-1)]).toEqual([2, SWEEP_INTERVAL_MS]);
    });
});
