import type { LoggedEntry } from "./activity-entry";
import type { DetailsCompleter } from "./details-completer";
import type { ShownLoggedEntry } from "./watch-activity.response";

export class ShownEntries implements AsyncIterableIterator<ShownLoggedEntry> {
    constructor(
        private readonly entries: AsyncIterableIterator<LoggedEntry>,
        private readonly details: DetailsCompleter,
    ) {}

    [Symbol.asyncIterator](): this {
        return this;
    }

    async next(): Promise<IteratorResult<ShownLoggedEntry>> {
        const { done, value } = await this.entries.next();
        if (done) return { done, value: undefined };
        return { done: false, value: await this.details.completeEntry(value) };
    }

    async return(): Promise<IteratorResult<ShownLoggedEntry>> {
        await this.entries.return?.();
        return { done: true, value: undefined };
    }
}
