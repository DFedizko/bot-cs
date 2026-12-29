type Waiting<T> = (result: IteratorResult<T>) => void;

export class LiveSourceStub<T> implements AsyncIterableIterator<T> {
    closed = false;
    private readonly items: T[];
    private waiting?: Waiting<T>;

    constructor(
        items: T[] = [],
        private readonly failure?: Error,
    ) {
        this.items = [...items];
    }

    [Symbol.asyncIterator](): this {
        return this;
    }

    async next(): Promise<IteratorResult<T>> {
        const value = this.items.shift();
        if (value !== undefined) return { done: false, value };
        if (this.failure) throw this.failure;
        return new Promise((resolve) => (this.waiting = resolve));
    }

    push(value: T): void {
        this.waiting?.({ done: false, value });
    }

    async return(): Promise<IteratorResult<T>> {
        this.closed = true;
        this.waiting?.({ done: true, value: undefined });
        return { done: true, value: undefined };
    }
}
