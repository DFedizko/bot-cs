export class KnownFacts extends Set<string> {
    constructor(private readonly limit: number) {
        super();
    }

    override add(factKey: string): this {
        super.add(factKey);
        const [oldest] = this;
        if (this.size > this.limit && oldest !== undefined) this.delete(oldest);
        return this;
    }
}
