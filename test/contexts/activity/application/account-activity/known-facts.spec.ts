import { KnownFacts } from "@/contexts/activity/application/account-activity/known-facts";

const LIMIT = 2;
const knowing = (...keys: string[]): KnownFacts => {
    const facts = new KnownFacts(LIMIT);
    keys.forEach((key) => facts.add(key));
    return facts;
};

describe("KnownFacts", () => {
    it("Should know a fact it was told", () => {
        const isKnown = knowing("first").has("first");

        expect(isKnown).toBe(true);
    });

    it("Should forget the oldest fact when there are too many", () => {
        const isKnown = knowing("first", "second", "third").has("first");

        expect(isKnown).toBe(false);
    });
});
