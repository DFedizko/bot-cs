import type { Container } from "inversify";
import type { PresentState } from "@/contexts/activity/application/watch-activity/watch-activity.response";
import { WatchActivityQuery } from "@/contexts/activity/application/watch-activity/watch-activity.query";
import { WATCH_ACTIVITY_HANDLER } from "@/contexts/activity/external/di/activity.identifiers";
import {
    ActivityMessages,
    type ActivityMessage,
} from "@/contexts/activity/infrastructure/controllers/activity-messages";
import { ACCOUNT_ID } from "./commands.builder";

const TIME_ZONE = "America/Sao_Paulo";

export const watch = async (container: Container, lastId?: string): Promise<AsyncIterator<ActivityMessage>> => {
    const query = new WatchActivityQuery({ accountId: ACCOUNT_ID, timeZone: TIME_ZONE, lastId });
    return new ActivityMessages(await container.get(WATCH_ACTIVITY_HANDLER).handle(query));
};

export const firstMessage = async (container: Container, lastId?: string): Promise<ActivityMessage> =>
    (await (await watch(container, lastId)).next()).value;

export const presentState = async (container: Container): Promise<PresentState> => {
    const message = await firstMessage(container);
    if (message.name !== "state") throw new Error("The page got no present state");
    return message.data;
};
