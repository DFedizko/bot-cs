import type { Container } from "inversify";
import type { ActivityEntry } from "@/contexts/activity/application/activity-entry";
import type {
    ActivityMessage,
    PresentState,
} from "@/contexts/activity/application/watch-activity/watch-activity.response";
import { WatchActivityQuery } from "@/contexts/activity/application/watch-activity/watch-activity.query";
import { ACTIVITY_LOG, WATCH_ACTIVITY_HANDLER } from "@/contexts/activity/external/di/activity.identifiers";
import { ACCOUNT_ID } from "./entries.builder";

const TIME_ZONE = "America/Sao_Paulo";

export const happen = (container: Container, ...entries: ActivityEntry[]): void =>
    entries.forEach((entry) => container.get(ACTIVITY_LOG).append({ key: crypto.randomUUID(), entry }));

export const watch = async (container: Container, lastId?: string): Promise<AsyncIterator<ActivityMessage>> => {
    const query = new WatchActivityQuery({ accountId: ACCOUNT_ID, timeZone: TIME_ZONE, lastId });
    const { messages } = await container.get(WATCH_ACTIVITY_HANDLER).handle(query);
    return messages[Symbol.asyncIterator]();
};

export const firstMessage = async (container: Container, lastId?: string): Promise<ActivityMessage> =>
    (await (await watch(container, lastId)).next()).value;

export const presentState = async (container: Container): Promise<PresentState> => {
    const message = await firstMessage(container);
    if (message.name !== "state") throw new Error("The page got no present state");
    return message.data;
};
