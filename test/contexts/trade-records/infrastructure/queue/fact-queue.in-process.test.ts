import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK, COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import {
    TRADE_RECORD_FACT_QUEUE,
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADE_RECORD_RETRY_POLICY,
    TRADE_RECORD_TIMER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RetryPolicy } from "@/contexts/trade-records/infrastructure/queue/retry-policy";
import { TimerFakeAdapter } from "../../external/scheduling/timer.fake-adapter";
import { queuedFact } from "./__mocks__/record-something.command";

const FAILED_AT = Date.parse("2026-12-09T12:00:00.000Z");
const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 1000;
const NEVER = new Promise<void>(() => {});

const failing = () => jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockRejectedValue(new Error("not listed yet"));

let container: Container;

describe("FactQueueInProcess", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(FAILED_AT));
        container.rebind(TRADE_RECORD_RETRY_POLICY).toConstantValue(new RetryPolicy(MAX_ATTEMPTS, BASE_DELAY_MS));
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it("Should dispatch the command of an enqueued fact", async () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
        const queue = container.get(TRADE_RECORD_FACT_QUEUE);

        queue.enqueue(queuedFact());
        await queue.whenIdle();

        expect(dispatchSpy).toHaveBeenCalledWith(queuedFact().command);
    });

    it("Should hand the fact back at once, before its command runs", () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockReturnValue(NEVER);

        container.get(TRADE_RECORD_FACT_QUEUE).enqueue(queuedFact());

        expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it("Should retry a failing command with a growing backoff until it succeeds", async () => {
        jest.spyOn(container.get(COMMAND_BUS), "dispatch")
            .mockRejectedValueOnce(new Error("first"))
            .mockRejectedValueOnce(new Error("second"))
            .mockResolvedValue();
        const queue = container.get(TRADE_RECORD_FACT_QUEUE);

        queue.enqueue(queuedFact());
        await queue.whenIdle();

        const timer = container.get(TRADE_RECORD_TIMER) as TimerFakeAdapter;
        expect(timer.delays.filter((delay) => delay > 0)).toEqual([BASE_DELAY_MS, 2 * BASE_DELAY_MS]);
    });

    describe("Given a command that keeps failing", () => {
        it("Should store the fact in the failed events table", async () => {
            failing();
            const queue = container.get(TRADE_RECORD_FACT_QUEUE);

            queue.enqueue(queuedFact());
            await queue.whenIdle();

            expect(await container.get(TRADE_RECORD_FAILED_EVENTS_DAO).listUnresolved()).toEqual([
                {
                    id: 1,
                    eventName: "item_sold",
                    payload: JSON.stringify(queuedFact().command),
                    error: "not listed yet",
                    attempts: MAX_ATTEMPTS,
                    firstFailedAt: FAILED_AT,
                    lastFailedAt: FAILED_AT,
                    resolvedAt: null,
                },
            ]);
        });

        it("Should raise an error-level alert with the trade record alert prefix", async () => {
            failing();
            const errorSpy = jest.spyOn(container.get(LOGGER), "error");
            const queue = container.get(TRADE_RECORD_FACT_QUEUE);

            queue.enqueue(queuedFact());
            await queue.whenIdle();

            expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/^\[trade-record-alert\] .*item_sold/));
        });

        it("Should keep recording the facts behind it", async () => {
            const dispatchSpy = failing().mockRejectedValueOnce(new Error("refused")).mockResolvedValue();
            const queue = container.get(TRADE_RECORD_FACT_QUEUE);

            queue.enqueue(queuedFact());
            queue.enqueue(queuedFact());
            await queue.whenIdle();

            expect(dispatchSpy).toHaveBeenCalledTimes(3);
        });
    });
});
