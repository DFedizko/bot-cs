import type { Container } from "inversify";
import {
    CLOCK,
    CSG_DELIVERY_HTTP,
    DELIVERY_REPOSITORY,
    DELIVERY_TRACKERS,
    SCHEDULER,
    TRACKING_OPTIONS,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import type { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { TradeId } from "@/contexts/delivery/domain/delivery/trade-id";
import type { TrackedDelivery } from "@/contexts/delivery/application/delivery-trackers";
import { ACCOUNT_ID, MARKET_NAME, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import type { SchedulerFakeAdapter } from "@/contexts/delivery/external/scheduling/scheduler.fake-adapter";
import type { ClockFakeAdapter } from "@/contexts/delivery/external/scheduling/clock.fake-adapter";

export const SECOND_ACCOUNT_ID = 404220;
export const SECOND_TRADE_ID = 26124999;
export const SECOND_TRADE_OFFER_ID = 298883999;
export const SECOND_ASSET_ID = "34511549999";
export const SECOND_STEAM_ACCOUNT = "second-buyer";

export const trackedDelivery = (overrides: Partial<TrackedDelivery> = {}): TrackedDelivery => ({
    tradeId: TRADE_ID,
    accountId: ACCOUNT_ID,
    itemName: MARKET_NAME,
    ...overrides,
});

export const fakeScheduler = (container: Container): SchedulerFakeAdapter =>
    container.get(SCHEDULER) as SchedulerFakeAdapter;

export const fakeClock = (container: Container): ClockFakeAdapter => container.get(CLOCK) as ClockFakeAdapter;

export const flushChecks = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

export const startTracking = async (
    container: Container,
    delivery: TrackedDelivery = trackedDelivery(),
): Promise<boolean> => {
    const tracked = container.get(DELIVERY_TRACKERS).track(delivery);
    await flushChecks();
    return tracked;
};

export const deliveryStatus = async (container: Container, tradeId = TRADE_ID): Promise<DeliveryStatus | undefined> =>
    (await container.get(DELIVERY_REPOSITORY).findByTradeId(new TradeId(tradeId)))?.getStatus();

export const moveClockTo = (container: Container, time: number): void => {
    const clock = fakeClock(container);
    clock.advance(time - clock.now());
};

export const tickUntil = (container: Container, end: number): Promise<void> => {
    const { checkIntervalMs } = container.get(TRACKING_OPTIONS);
    const ticks = Math.floor((end - fakeClock(container).now()) / checkIntervalMs);
    return Array.from({ length: ticks }).reduce<Promise<void>>(async (previous) => {
        await previous;
        fakeClock(container).advance(checkIntervalMs);
        await fakeScheduler(container).tick();
    }, Promise.resolve());
};

export const disputeTimes = (container: Container): number[] => {
    const times: number[] = [];
    const http = container.get(CSG_DELIVERY_HTTP);
    const dispute = http.disputeTrade.bind(http);
    jest.spyOn(http, "disputeTrade").mockImplementation((request) => {
        times.push(fakeClock(container).now());
        return dispute(request);
    });
    return times;
};
