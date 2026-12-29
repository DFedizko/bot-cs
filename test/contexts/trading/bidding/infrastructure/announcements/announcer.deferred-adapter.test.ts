import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ANNOUNCEMENT_TIMER, ANNOUNCER } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ASYNC_EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { ItemsSeenEvent } from "@/contexts/shared-kernel/events/items-seen.event";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";
import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";

const MAX_WAITING = 1_000;
const DROPPED = 2;

const seen = (count: number) => new ItemsSeenEvent({ accountId: 1, count, latestName: "An item", at: 1 });
const settle = (): Promise<void> => new Promise((resolve) => queueMicrotask(resolve));

const announceAll = (count: number): void =>
    Array.from({ length: count }, (_, index) => seen(index + 1)).forEach((event) =>
        container.get(ANNOUNCER).announce(event),
    );

let container: Container;
let timer: HeldTimerFakeAdapter;
let logger: LoggerInMemory;

const listen = (): unknown[] => {
    const received: unknown[] = [];
    container
        .get(ASYNC_EVENT_BUS)
        .addSubscribers([
            { subscribedTo: () => ItemsSeenEvent.EVENT_NAME, on: async ({ payload }) => void received.push(payload) },
        ]);
    return received;
};
const loggedEvents = (): string[] => logger.entries.map(({ event }) => event);

describe("AnnouncerDeferredAdapter", () => {
    beforeEach(() => {
        container = testContainer();
        timer = new HeldTimerFakeAdapter();
        logger = new LoggerInMemory(new LogContextAlsAdapter());
        container.rebind(ANNOUNCEMENT_TIMER).toConstantValue(timer);
        container.rebind(LOGGER).toConstantValue(logger);
    });

    it("Should publish nothing while the bot is still at work", () => {
        const received = listen();

        announceAll(1);

        expect(received).toEqual([]);
    });

    it("Should publish everything in order when the bot is free", () => {
        const received = listen();
        announceAll(3);

        timer.runNext();

        expect(received).toMatchObject([{ count: 1 }, { count: 2 }, { count: 3 }]);
    });

    it("Should ask for the bot's free time once for everything that waits", () => {
        announceAll(3);

        expect(timer.delays).toHaveLength(1);
    });

    it("Should log a listener that fails and still publish the next event", async () => {
        const received = listen();
        jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockRejectedValueOnce(new Error("A listener broke"));
        announceAll(2);

        timer.runNext();
        await settle();

        expect(received).toMatchObject([{ count: 2 }]);
        expect(loggedEvents()).toEqual([BIDDING_LOG_EVENTS.ANNOUNCEMENT_FAILED]);
    });

    describe("When too much is waiting", () => {
        it("Should drop what comes next", () => {
            const received = listen();
            announceAll(MAX_WAITING + 1);

            timer.runNext();

            expect(received).toHaveLength(MAX_WAITING);
        });

        it("Should log how many it dropped, once", () => {
            announceAll(MAX_WAITING + DROPPED);

            timer.runNext();

            expect(logger.entries).toMatchObject([
                { event: BIDDING_LOG_EVENTS.ANNOUNCEMENTS_DROPPED, fields: { count: DROPPED } },
            ]);
        });
    });
});
