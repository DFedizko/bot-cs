import { Instant } from "../domain-primitives/instant";
import { EmptyFactKeyError } from "./empty-fact-key.error";
import { ValueObject } from "./value-object";

export type FactPrimitives = { key: string; at: number };

type FactProps = { key: string; at: Instant };

export class Fact extends ValueObject<FactProps> {
    private static readonly KEY_SEPARATOR = ":";

    private constructor(props: FactProps) {
        super(props);
    }

    static of({ key, at }: FactPrimitives): Fact {
        if (key.trim().length === 0) throw new EmptyFactKeyError();
        return new Fact({ key, at: new Instant(at) });
    }

    getKey(): string {
        return this.value.key;
    }

    getAt(): Instant {
        return this.value.at;
    }

    derive(suffix: string): Fact {
        if (suffix.trim().length === 0) throw new EmptyFactKeyError();
        return new Fact({ key: `${this.value.key}${Fact.KEY_SEPARATOR}${suffix}`, at: this.value.at });
    }
}
