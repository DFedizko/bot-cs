import type { LoggedEntry } from "../../application/watch-activity/activity-entry";

type LogReading = { entry?: LoggedEntry; position: number; isTooOld: boolean };

export type LogReader = {
    readAfter(position: number): LogReading;
    onAppend(wake: () => void): () => void;
};

export class LogCursor implements AsyncIterableIterator<LoggedEntry> {
    private static readonly ENDED: IteratorResult<LoggedEntry> = { done: true, value: undefined };
    private wake?: () => void;
    private isClosed = false;
    private readonly stopListening: () => void;

    constructor(
        private position: number,
        private readonly log: LogReader,
    ) {
        this.stopListening = log.onAppend(() => this.wake?.());
    }

    [Symbol.asyncIterator](): this {
        return this;
    }

    async next(): Promise<IteratorResult<LoggedEntry>> {
        if (this.isClosed) return LogCursor.ENDED;
        const { entry, position, isTooOld } = this.log.readAfter(this.position);
        if (isTooOld) return this.return();
        this.position = position;
        if (entry) return { done: false, value: entry };
        await new Promise<void>((resolve) => (this.wake = resolve));
        return this.next();
    }

    async return(): Promise<IteratorResult<LoggedEntry>> {
        this.isClosed = true;
        this.stopListening();
        this.wake?.();
        return LogCursor.ENDED;
    }
}
