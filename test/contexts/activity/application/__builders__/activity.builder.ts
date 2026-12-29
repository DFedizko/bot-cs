import type { Container } from "inversify";
import type { AccountActivityPrimitives } from "@/contexts/activity/application/account-activity/account-activity";
import type { ActivitySnapshot } from "@/contexts/activity/application/watch-activity/activity-feed";
import { ACTIVITY_FEED } from "@/contexts/activity/external/di/activity.identifiers";
import type { Command } from "@/packages/building-blocks/command";
import type { Event } from "@/packages/building-blocks/event";
import { ASYNC_EVENT_BUS, ASYNC_EVENT_LISTENER, COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { ACCOUNT_ID } from "./commands.builder";

export const happen = async (container: Container, ...commands: Command[]): Promise<void> => {
    await Promise.all(commands.map((command) => container.get(COMMAND_BUS).dispatch(command)));
};

export const announce = async (container: Container, ...events: Event<unknown>[]): Promise<void> => {
    const bus = container.get(ASYNC_EVENT_BUS);
    bus.addSubscribers(await container.getAllAsync(ASYNC_EVENT_LISTENER));
    await bus.publish(events);
};

export const snapshot = (container: Container): ActivitySnapshot => container.get(ACTIVITY_FEED).presentOf(ACCOUNT_ID);

export const toldEntries = (container: Container) => snapshot(container).latest.map(({ entry }) => entry);

export const activityAfter = async (
    container: Container,
    ...commands: Command[]
): Promise<AccountActivityPrimitives> => {
    await happen(container, ...commands);
    return snapshot(container).activity;
};
