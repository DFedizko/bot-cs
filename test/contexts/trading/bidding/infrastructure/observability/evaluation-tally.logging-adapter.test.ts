import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { BIDDING_TIMER, EVALUATION_TALLY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";

const ONE_MINUTE_MS = 60_000;
const ABOVE_PERCENTAGE = "AboveRecommendedPercentage(-4.06%)";
const OTHER_ABOVE_PERCENTAGE = "AboveRecommendedPercentage(-2.10%)";
const ABOVE_VALUE = "AboveMaxValue(16)";

const timerOf = (container: Container) => container.get(BIDDING_TIMER) as HeldTimerFakeAdapter;
const summaries = (container: Container) => logged(container).entriesOf(BIDDING_LOG_EVENTS.ITEMS_EVALUATED);

let container: Container;

describe("EvaluationTallyLoggingAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should summarize the evaluations every minute", () => {
        container.get(EVALUATION_TALLY).start();

        expect(timerOf(container).delays).toEqual([ONE_MINUTE_MS]);
    });

    it("Should log the counts of each verdict at info", () => {
        const tally = container.get(EVALUATION_TALLY);
        tally.start();
        tally.record("approved");
        tally.record("rejected", [ABOVE_VALUE]);
        tally.record("skipped");
        tally.record("unwanted");
        tally.record("unwanted");

        timerOf(container).runNext();

        expect(summaries(container)[0]).toMatchObject({
            level: "info",
            fields: { periodMs: ONE_MINUTE_MS, evaluated: 3, approved: 1, rejected: 1, skipped: 1, unwanted: 2 },
        });
    });

    it("Should count the items ignored while paused apart from the evaluated ones", () => {
        const tally = container.get(EVALUATION_TALLY);
        tally.start();
        tally.record("paused");
        tally.record("paused");

        timerOf(container).runNext();

        expect(summaries(container)[0].fields).toMatchObject({ evaluated: 0, unwanted: 0, paused: 2 });
    });

    it("Should rank the failure reasons by how often they happened, whatever their values", () => {
        const tally = container.get(EVALUATION_TALLY);
        tally.start();
        tally.record("rejected", [ABOVE_VALUE]);
        tally.record("rejected", [ABOVE_PERCENTAGE]);
        tally.record("rejected", [OTHER_ABOVE_PERCENTAGE]);

        timerOf(container).runNext();

        expect(summaries(container)[0].fields.topFailures).toEqual([
            { reason: "AboveRecommendedPercentage", count: 2 },
            { reason: "AboveMaxValue", count: 1 },
        ]);
    });

    it("Should start counting again after each summary", () => {
        const tally = container.get(EVALUATION_TALLY);
        tally.start();
        tally.record("approved");
        timerOf(container).runNext();

        timerOf(container).runNext();

        expect(summaries(container)[1].fields).toMatchObject({ evaluated: 0, approved: 0, topFailures: [] });
    });
});
