import type { Container } from "inversify";
import type { HeldTimerFakeAdapter } from "@/contexts/trade-records/external/scheduling/held-timer.fake-adapter";
import { ANNOUNCEMENT_TIMER } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import type { Event } from "@/packages/building-blocks/event";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";

const announcementTimerOf = (container: Container) => container.get(ANNOUNCEMENT_TIMER) as HeldTimerFakeAdapter;

export const runAnnouncements = (container: Container): void => {
    const timer = announcementTimerOf(container);
    timer.delays.forEach(() => timer.runNext());
};

export const collectAnnounced = (container: Container, ...names: string[]): unknown[] => {
    const payloads: unknown[] = [];
    const collect = async ({ payload }: Event<unknown>) => void payloads.push(payload);
    container.get(ASYNC_EVENT_BUS).addSubscribers(names.map((name) => ({ subscribedTo: () => name, on: collect })));
    return payloads;
};
