import type { CommandBus } from "@/packages/application/command-bus";
import type { DeferredCommandFailures } from "@/packages/application/deferred-command-failures";
import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import { CAUSED_BY } from "@/packages/application/deferred-command-queue";
import { DeferredCommandQueueInProcess } from "@/packages/infrastructure/deferred-command/deferred-command-queue.in-process";
import { RetryPolicy } from "@/packages/infrastructure/deferred-command/retry-policy";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { ClockFakeAdapter } from "../../external/clock/clock.fake-adapter";
import { TimerFakeAdapter } from "../../external/scheduling/timer.fake-adapter";
import { deferredShipment } from "./__stubs__/ship-order.command";
import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";
import type { LogFields } from "@/packages/application/logger";

const FAILED_AT = Date.parse("2026-12-09T12:00:00.000Z");
const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 1000;
const REASON = "warehouse closed";
const TRADE_ID = 111;
const DEPOSIT_ID = 9;
const OTHER_EVENT = "other_event";
const NEVER = new Promise<void>(() => {});

const busStub = () => ({ dispatch: jest.fn(async () => {}), register: jest.fn() }) satisfies CommandBus;
const failuresStub = () => ({ handOver: jest.fn(async () => {}) }) satisfies DeferredCommandFailures;
const loggerStub = () => new LoggerInMemory();

const queueWith = (
    bus: CommandBus,
    failures = failuresStub(),
    timer: Timer = new TimerFakeAdapter(),
    logger = loggerStub(),
    context = new LogContextAlsAdapter(),
) =>
    new DeferredCommandQueueInProcess(
        bus,
        failures,
        new RetryPolicy(MAX_ATTEMPTS, BASE_DELAY_MS),
        timer,
        new ClockFakeAdapter(FAILED_AT),
        logger,
        context,
    );

describe("DeferredCommandQueueInProcess", () => {
    it("Should dispatch the command of a deferred command", async () => {
        const bus = busStub();
        const queue = queueWith(bus);

        queue.enqueue(deferredShipment());
        await queue.whenIdle();

        expect(bus.dispatch).toHaveBeenCalledWith(deferredShipment().command);
    });

    it("Should hand control back at once, before the command runs", () => {
        const bus = busStub();
        bus.dispatch.mockReturnValue(NEVER);

        queueWith(bus).enqueue(deferredShipment());

        expect(bus.dispatch).not.toHaveBeenCalled();
    });

    it("Should retry a failing command with a growing backoff until it succeeds", async () => {
        const bus = busStub();
        bus.dispatch.mockRejectedValueOnce(new Error("first")).mockRejectedValueOnce(new Error("second"));
        const timer = new TimerFakeAdapter();
        const queue = queueWith(bus, failuresStub(), timer);

        queue.enqueue(deferredShipment());
        await queue.whenIdle();

        expect(timer.delays.filter((delay) => delay > 0)).toEqual([BASE_DELAY_MS, 2 * BASE_DELAY_MS]);
    });

    it("Should wait only for the commands of one event, not for another's retry", async () => {
        const bus = busStub();
        bus.dispatch.mockRejectedValueOnce(new Error("too early"));
        const timer = { defer: (run: () => void, delayMs: number) => void (delayMs === 0 && queueMicrotask(run)) };
        const queue = queueWith(bus, failuresStub(), timer);
        queue.enqueue(deferredShipment());
        queue.enqueue({ ...deferredShipment(), eventName: OTHER_EVENT });

        await queue.whenIdle(OTHER_EVENT);

        expect(bus.dispatch).toHaveBeenCalledTimes(2);
    });

    it("Should wait through the retries of the event's own command", async () => {
        const bus = busStub();
        bus.dispatch.mockRejectedValueOnce(new Error("too early"));
        const queue = queueWith(bus);
        queue.enqueue({ ...deferredShipment(), eventName: OTHER_EVENT });

        await queue.whenIdle(OTHER_EVENT);

        expect(bus.dispatch).toHaveBeenCalledTimes(2);
    });

    describe("Given a command that keeps failing", () => {
        it("Should hand the failure over after the last attempt, with its reason and timing", async () => {
            const bus = busStub();
            bus.dispatch.mockRejectedValue(new Error(REASON));
            const failures = failuresStub();
            const queue = queueWith(bus, failures);

            queue.enqueue(deferredShipment());
            await queue.whenIdle();

            expect(failures.handOver).toHaveBeenCalledWith({
                deferred: deferredShipment(),
                reason: REASON,
                attempts: MAX_ATTEMPTS,
                firstFailedAt: FAILED_AT,
                lastFailedAt: FAILED_AT,
            });
        });

        it("Should keep running the commands behind it", async () => {
            const bus = busStub();
            bus.dispatch.mockRejectedValueOnce(new Error(REASON));
            const queue = queueWith(bus);

            queue.enqueue(deferredShipment());
            queue.enqueue(deferredShipment());
            await queue.whenIdle();

            expect(bus.dispatch).toHaveBeenCalledTimes(3);
        });

        it("Should log, and keep going, when the failure cannot be handed over", async () => {
            const bus = busStub();
            bus.dispatch.mockRejectedValue(new Error(REASON));
            const failures = failuresStub();
            const handOverFailure = new Error("disk full");
            failures.handOver.mockRejectedValue(handOverFailure);
            const logger = loggerStub();
            const queue = queueWith(bus, failures, new TimerFakeAdapter(), logger);

            queue.enqueue(deferredShipment());
            await queue.whenIdle();

            expect(logger.entriesOf(PACKAGES_LOG_EVENTS.DEFERRED_COMMAND_LOST)).toEqual([
                {
                    level: "error",
                    event: PACKAGES_LOG_EVENTS.DEFERRED_COMMAND_LOST,
                    fields: { eventName: expect.any(String) },
                    error: handOverFailure,
                },
            ]);
        });
    });

    it("Should run each command in the log context it was enqueued in, not another's", async () => {
        const context = new LogContextAlsAdapter();
        const seen: LogFields[] = [];
        const bus = busStub();
        bus.dispatch.mockImplementation(async () => void seen.push(context.fields()));
        const queue = queueWith(bus, failuresStub(), new TimerFakeAdapter(), loggerStub(), context);
        context.run({ tradeId: TRADE_ID }, () => queue.enqueue(deferredShipment()));
        context.run({ depositId: DEPOSIT_ID }, () => queue.enqueue(deferredShipment()));

        await queue.whenIdle();

        expect(seen.map(({ tradeId, depositId }) => ({ tradeId, depositId }))).toEqual([
            { tradeId: TRADE_ID, depositId: undefined },
            { tradeId: undefined, depositId: DEPOSIT_ID },
        ]);
    });

    it("Should tell the command's log context which event caused it", async () => {
        const context = new LogContextAlsAdapter();
        const seen: LogFields[] = [];
        const bus = busStub();
        bus.dispatch.mockImplementation(async () => void seen.push(context.fields()));
        const queue = queueWith(bus, failuresStub(), new TimerFakeAdapter(), loggerStub(), context);
        queue.enqueue(deferredShipment());

        await queue.whenIdle();

        expect(seen).toEqual([{ [CAUSED_BY]: deferredShipment().eventName }]);
    });

    it("Should hand a failure over in the log context of the command that failed", async () => {
        const context = new LogContextAlsAdapter();
        const bus = busStub();
        bus.dispatch.mockResolvedValueOnce().mockRejectedValue(new Error(REASON));
        const failures = failuresStub();
        const seen: LogFields[] = [];
        failures.handOver.mockImplementation(async () => void seen.push(context.fields()));
        const queue = queueWith(bus, failures, new TimerFakeAdapter(), loggerStub(), context);
        context.run({ tradeId: TRADE_ID }, () => queue.enqueue(deferredShipment()));
        context.run({ depositId: DEPOSIT_ID }, () => queue.enqueue(deferredShipment()));

        await queue.whenIdle();

        expect(seen.map(({ tradeId, depositId }) => ({ tradeId, depositId }))).toEqual([
            { tradeId: undefined, depositId: DEPOSIT_ID },
        ]);
    });
});
