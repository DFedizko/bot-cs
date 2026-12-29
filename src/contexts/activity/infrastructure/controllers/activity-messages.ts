import type { ActivityEntry } from "../../application/watch-activity/activity-entry";
import type { PresentState, WatchActivityResponse } from "../../application/watch-activity/watch-activity.response";

export type ActivityMessage =
    | { id: string; name: "state"; data: PresentState }
    | { id: string; name: ActivityEntry["kind"]; data: ActivityEntry };

export class ActivityMessages implements AsyncIterableIterator<ActivityMessage> {
    private present: WatchActivityResponse["present"];
    private readonly live: WatchActivityResponse["live"];

    constructor({ present, live }: WatchActivityResponse) {
        this.present = present;
        this.live = live;
    }

    [Symbol.asyncIterator](): this {
        return this;
    }

    async next(): Promise<IteratorResult<ActivityMessage>> {
        if (this.present) return this.tellPresent(this.present);
        const { done, value } = await this.live.next();
        if (done) return { done, value: undefined };
        const { id, entry } = value;
        return { done: false, value: { id, name: entry.kind, data: entry } };
    }

    async return(): Promise<IteratorResult<ActivityMessage>> {
        await this.live.return?.();
        return { done: true, value: undefined };
    }

    private tellPresent({ id, state }: { id: string; state: PresentState }): IteratorResult<ActivityMessage> {
        this.present = null;
        return { done: false, value: { id, name: "state", data: state } };
    }
}
