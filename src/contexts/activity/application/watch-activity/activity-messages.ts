import type { LoggedEntry } from "../activity-log";
import type { ActivityMessage } from "./watch-activity.response";

export class ActivityMessages implements AsyncIterableIterator<ActivityMessage> {
    constructor(
        private readonly live: AsyncIterableIterator<LoggedEntry>,
        private first?: ActivityMessage,
    ) {}

    [Symbol.asyncIterator](): this {
        return this;
    }

    async next(): Promise<IteratorResult<ActivityMessage>> {
        if (this.first) return this.tellFirst(this.first);
        const { done, value } = await this.live.next();
        if (done) return { done, value: undefined };
        const { id, entry } = value;
        return { done: false, value: { id, name: entry.kind, data: entry } };
    }

    async return(): Promise<IteratorResult<ActivityMessage>> {
        await this.live.return?.();
        return { done: true, value: undefined };
    }

    private tellFirst(value: ActivityMessage): IteratorResult<ActivityMessage> {
        this.first = undefined;
        return { done: false, value };
    }
}
