import { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { ItemsSeenEvent } from "@/contexts/shared-kernel/events/items-seen.event";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { AnnouncerDeferredAdapter } from "@/contexts/trading/bidding/infrastructure/announcements/announcer.deferred-adapter";
import type { Event } from "@/packages/building-blocks/event";
import { EventBusInMemoryAsync } from "@/packages/external/event-bus/event-bus.in-memory-async";
import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";
import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";

const MAX_WAITING = 1_000;

const seen = (count: number) => new ItemsSeenEvent({ accountId: 1, count, latestName: "An item", at: 1 });
const settle = (): Promise<void> => new Promise((resolve) => queueMicrotask(resolve));

let timer: HeldTimerFakeAdapter;
let bus: EventBusInMemoryAsync;
let logger: LoggerInMemory;
let announcer: AnnouncerDeferredAdapter;

const listen = (on: (event: Event<unknown>) => void): void =>
    bus.addSubscribers([{ subscribedTo: () => ItemsSeenEvent.EVENT_NAME, on: async (event) => on(event) }]);

describe("AnnouncerDeferredAdapter", () => {
    beforeEach(() => {
        timer = new HeldTimerFakeAdapter();
        bus = new EventBusInMemoryAsync();
        logger = new LoggerInMemory(new LogContextAlsAdapter());
        announcer = new AnnouncerDeferredAdapter(bus, timer, logger);
    });

    it("Should publish nothing while the bot is still at work", () => {
        const listener = jest.fn();
        listen(listener);

        announcer.announce(seen(1));

        expect([listener.mock.calls, timer.delays]).toEqual([[], [0]]);
    });

    it("Should publish everything in order, once, when the bot is free", () => {
        const received: unknown[] = [];
        listen(({ payload }) => received.push(payload));

        [1, 2, 3].forEach((count) => announcer.announce(seen(count)));
        timer.runNext();

        expect(received).toMatchObject([{ count: 1 }, { count: 2 }, { count: 3 }]);
        expect(timer.delays).toEqual([]);
    });

    it("Should log a listener that fails and still publish the next event", async () => {
        const received: unknown[] = [];
        jest.spyOn(bus, "publish").mockRejectedValueOnce(new Error("A listener broke"));
        listen(({ payload }) => received.push(payload));

        [1, 2].forEach((count) => announcer.announce(seen(count)));
        timer.runNext();
        await settle();

        expect(received).toMatchObject([{ count: 2 }]);
        expect(logger.entries.map(({ event }) => event)).toEqual([BIDDING_LOG_EVENTS.ANNOUNCEMENT_FAILED]);
    });

    it("Should drop what comes when too much is waiting", () => {
        const received: unknown[] = [];
        listen(({ payload }) => received.push(payload));

        Array.from({ length: MAX_WAITING + 1 }, (_, count) => announcer.announce(seen(count)));
        timer.runNext();

        expect(received).toHaveLength(MAX_WAITING);
    });
});
