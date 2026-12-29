import { BoundedMap } from "./bounded-map";

export type OutcomeResult = "won" | "lost" | "left" | "sold";
export type Outcome = { itemId: string; result: OutcomeResult; at: number };

export class Outcomes {
    private static readonly LIMIT = 1_000;
    private readonly ofItems = new BoundedMap<Outcome>(Outcomes.LIMIT);

    note(outcome: Outcome): void {
        const known = this.ofItems.get(outcome.itemId)?.result;
        if (known === outcome.result || known === "won") return;
        this.ofItems.delete(outcome.itemId);
        this.ofItems.set(outcome.itemId, outcome);
    }

    toPrimitives(): readonly Outcome[] {
        return [...this.ofItems.values()];
    }
}
