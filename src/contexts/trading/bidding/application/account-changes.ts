export class AccountChanges {
    private running = 0;
    private version = 0;

    async during<TResult>(change: () => Promise<TResult>): Promise<TResult> {
        this.running += 1;
        this.version += 1;
        try {
            return await change();
        } finally {
            this.running -= 1;
            this.version += 1;
        }
    }

    mark(): number {
        return this.version;
    }

    unchangedSince(mark: number): boolean {
        return this.running === 0 && this.version === mark;
    }
}
