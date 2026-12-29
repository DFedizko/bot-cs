import type { Clock } from "@/packages/application/clock";

export type SessionCheck = () => Promise<boolean>;

export class SessionBoundStream implements AsyncIterableIterator<string> {
    private static readonly BETWEEN_CHECKS_MS = 5_000;
    private readonly chunks: AsyncIterator<string>;
    private checkedAt: number;

    constructor(
        stream: AsyncIterable<string>,
        private readonly isSignedIn: SessionCheck,
        private readonly clock: Clock,
    ) {
        this.chunks = stream[Symbol.asyncIterator]();
        this.checkedAt = clock.now();
    }

    [Symbol.asyncIterator](): this {
        return this;
    }

    async next(): Promise<IteratorResult<string>> {
        const chunk = await this.chunks.next();
        if (chunk.done || (await this.isStillOpen())) return chunk;
        return this.return();
    }

    async return(): Promise<IteratorResult<string>> {
        await this.chunks.return?.();
        return { done: true, value: undefined };
    }

    private async isStillOpen(): Promise<boolean> {
        const now = this.clock.now();
        if (now - this.checkedAt < SessionBoundStream.BETWEEN_CHECKS_MS) return true;
        this.checkedAt = now;
        return this.isSignedIn().catch(() => false);
    }
}
