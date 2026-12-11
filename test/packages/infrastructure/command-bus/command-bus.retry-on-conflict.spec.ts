import type { CommandBus } from "@/packages/application/command-bus";
import { RetryOnConflictCommandBus } from "@/packages/infrastructure/command-bus/command-bus.retry-on-conflict";
import { ConcurrencyConflictError } from "@/packages/error/concurrency-conflict.error";
import { ShipOrderCommand } from "../deferred-command/__stubs__/ship-order.command";

const MAX_ATTEMPTS = 3;
const STREAM = "order-42";
const STALE_VERSION = 2;

const conflict = () => new ConcurrencyConflictError(STREAM, STALE_VERSION);
const busStub = () => ({ dispatch: jest.fn(async () => {}), register: jest.fn() }) satisfies CommandBus;

describe("RetryOnConflictCommandBus", () => {
    it("Should run the command again when it lost a concurrency conflict", async () => {
        const inner = busStub();
        inner.dispatch.mockRejectedValueOnce(conflict());

        await new RetryOnConflictCommandBus(inner, MAX_ATTEMPTS).dispatch(new ShipOrderCommand(42));

        expect(inner.dispatch).toHaveBeenCalledTimes(2);
    });

    it("Should give up after a named small number of attempts, with the conflict", async () => {
        const inner = busStub();
        inner.dispatch.mockRejectedValue(conflict());

        const dispatched = new RetryOnConflictCommandBus(inner, MAX_ATTEMPTS).dispatch(new ShipOrderCommand(42));

        await expect(dispatched).rejects.toBeInstanceOf(ConcurrencyConflictError);
        expect(inner.dispatch).toHaveBeenCalledTimes(MAX_ATTEMPTS);
    });

    it("Should not run again a command that failed for another reason", async () => {
        const inner = busStub();
        inner.dispatch.mockRejectedValue(new Error("disk full"));

        await new RetryOnConflictCommandBus(inner, MAX_ATTEMPTS).dispatch(new ShipOrderCommand(42)).catch(() => {});

        expect(inner.dispatch).toHaveBeenCalledTimes(1);
    });

    it("Should register handlers on the bus it decorates", () => {
        const inner = busStub();
        const handler = { subscribedTo: () => ShipOrderCommand.COMMAND_NAME, handle: async () => {} };

        new RetryOnConflictCommandBus(inner, MAX_ATTEMPTS).register(handler);

        expect(inner.register).toHaveBeenCalledWith(handler);
    });
});
