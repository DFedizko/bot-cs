import { Specification } from "@/packages/building-blocks/specification";
import type { BotAttempt } from "./bot-attempt";

export class WonByTheBot extends Specification<number> {
    constructor(private readonly attempts: readonly BotAttempt[]) {
        super();
    }

    isSatisfiedBy(purchaseCents: number): boolean {
        return this.attempts.some((attempt) => attempt.wins(purchaseCents));
    }
}
