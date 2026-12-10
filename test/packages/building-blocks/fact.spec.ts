import { Fact } from "@/packages/building-blocks/fact";
import { EmptyFactKeyError } from "@/packages/building-blocks/empty-fact-key.error";
import { Instant } from "@/packages/domain-primitives/instant";
import { DomainError } from "@/packages/error/domain-error";
import { InvalidInstantError } from "@/packages/error/invalid-instant.error";

const KEY = "order:42:shipped";
const AT = Date.parse("2026-12-09T12:00:00.000Z");
const LATER = AT + 1;
const BEFORE_EPOCH = -1;
const BLANK = "  ";

describe("Fact", () => {
    it("Should hold its key and the moment it happened", () => {
        const fact = Fact.of({ key: KEY, at: AT });

        expect([fact.getKey(), fact.getAt()]).toEqual([KEY, new Instant(AT)]);
    });

    it("Should equal a fact with the same key and moment", () => {
        expect(Fact.of({ key: KEY, at: AT }).equals(Fact.of({ key: KEY, at: AT }))).toBe(true);
    });

    it("Should differ from a fact with the same key at another moment", () => {
        expect(Fact.of({ key: KEY, at: AT }).equals(Fact.of({ key: KEY, at: LATER }))).toBe(false);
    });

    it.each(["", "   "])("Should refuse the key %p, as a domain error", (key) => {
        expect(() => Fact.of({ key, at: AT })).toThrow(EmptyFactKeyError);
        expect(() => Fact.of({ key, at: AT })).toThrow(DomainError);
    });

    it("Should derive a fact of the same moment whose key extends its own", () => {
        const derived = Fact.of({ key: KEY, at: AT }).derive("notified");

        expect(derived.equals(Fact.of({ key: `${KEY}:notified`, at: AT }))).toBe(true);
    });

    it("Should refuse a moment that is not one", () => {
        const create = () => Fact.of({ key: KEY, at: BEFORE_EPOCH });

        expect(create).toThrow(InvalidInstantError);
    });

    it("Should refuse to derive a fact with a blank suffix", () => {
        const fact = Fact.of({ key: KEY, at: AT });

        expect(() => fact.derive(BLANK)).toThrow(EmptyFactKeyError);
    });

    it("Should be frozen", () => {
        expect(Object.isFrozen(Fact.of({ key: KEY, at: AT }))).toBe(true);
    });
});
