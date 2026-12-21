import { StopwatchPerformanceAdapter } from "@/packages/external/clock/stopwatch.performance-adapter";

const START = 1000.25;
const END = 1012.75;
const ELAPSED = 12.5;

describe("StopwatchPerformanceAdapter", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("Should give the milliseconds since it started", () => {
        jest.spyOn(performance, "now").mockReturnValueOnce(START).mockReturnValueOnce(END);
        const elapsed = new StopwatchPerformanceAdapter().start();

        const milliseconds = elapsed();

        expect(milliseconds).toBe(ELAPSED);
    });
});
