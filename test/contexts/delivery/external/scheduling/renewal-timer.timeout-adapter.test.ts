import { RenewalTimerTimeoutAdapter } from "@/contexts/delivery/external/scheduling/renewal-timer.timeout-adapter";

const DELAY_MS = 60_000;
const BEFORE_DELAY_MS = DELAY_MS - 1;
const MANY_DELAYS_MS = DELAY_MS * 5;

describe("RenewalTimerTimeoutAdapter", () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("Should run the task once after the delay", () => {
        const task = jest.fn(() => Promise.resolve());
        new RenewalTimerTimeoutAdapter().after(DELAY_MS, task);

        jest.advanceTimersByTime(MANY_DELAYS_MS);

        expect(task).toHaveBeenCalledTimes(1);
    });

    it("Should not run the task before the delay", () => {
        const task = jest.fn(() => Promise.resolve());
        new RenewalTimerTimeoutAdapter().after(DELAY_MS, task);

        jest.advanceTimersByTime(BEFORE_DELAY_MS);

        expect(task).not.toHaveBeenCalled();
    });

    it("Should not run a cancelled task", () => {
        const task = jest.fn(() => Promise.resolve());
        const scheduled = new RenewalTimerTimeoutAdapter().after(DELAY_MS, task);

        scheduled.cancel();

        jest.advanceTimersByTime(MANY_DELAYS_MS);
        expect(task).not.toHaveBeenCalled();
    });
});
