import { EmptyFactKeyError } from "./errors/empty-fact-key.error";

export type FactPrimitives = { key: string; at: number };

export class Fact {
    private constructor(
        readonly key: string,
        readonly at: number,
    ) {}

    static of({ key, at }: FactPrimitives): Fact {
        if (key.trim().length === 0) throw new EmptyFactKeyError();
        return new Fact(key, at);
    }

    derive(suffix: string): Fact {
        return new Fact(`${this.key}:${suffix}`, this.at);
    }
}
