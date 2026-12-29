export class BoundedMap<TValue> extends Map<string, TValue> {
    constructor(private readonly limit: number) {
        super();
    }

    override set(key: string, value: TValue): this {
        super.set(key, value);
        const [oldest] = this.keys();
        if (this.size > this.limit && oldest !== undefined) this.delete(oldest);
        return this;
    }
}
