import type { ActivityEntry } from "@/contexts/activity/application/watch-activity/activity-entry";
import { RecallTradesCommand } from "@/contexts/activity/application/recall-trades/recall-trades.command";
import { WatchActivityQuery } from "@/contexts/activity/application/watch-activity/watch-activity.query";
import type { PresentState } from "@/contexts/activity/application/watch-activity/watch-activity.response";
import {
    ActivityMessages,
    type ActivityMessage,
} from "@/contexts/activity/infrastructure/controllers/activity-messages";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { COMMAND_BUS, QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import type { LiveWorld } from "./live-world.builder";

export class ActivityPage {
    readonly messages: ActivityMessage[] = [];

    private constructor(private readonly source: AsyncIterator<ActivityMessage>) {
        void this.read();
    }

    static async open(world: LiveWorld, lastId?: string): Promise<ActivityPage> {
        const query = new WatchActivityQuery({ accountId: ACCOUNT_ID, timeZone: "UTC", lastId });
        await (await world.bot.getAsync(COMMAND_BUS)).dispatch(new RecallTradesCommand(ACCOUNT_ID));
        const activity = await (await world.bot.getAsync(QUERY_BUS)).ask(query);
        const page = new ActivityPage(new ActivityMessages(activity));
        await world.pass(0);
        return page;
    }

    get state(): PresentState {
        const [first] = this.messages;
        if (first?.name !== "state") throw new Error("The page got no present state");
        return first.data;
    }

    get live(): ActivityEntry[] {
        return this.messages.flatMap((message) => (message.name === "state" ? [] : [message.data]));
    }

    get kinds(): string[] {
        return this.live.map(({ kind }) => kind);
    }

    close(): void {
        void this.source.return?.();
    }

    private async read(): Promise<void> {
        const { done, value } = await this.source.next();
        if (done) return;
        this.messages.push(value);
        await this.read();
    }
}
