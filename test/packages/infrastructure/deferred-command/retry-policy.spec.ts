import { RetryPolicy } from "@/packages/infrastructure/deferred-command/retry-policy";

const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 1000;

describe("RetryPolicy", () => {
    it("Should allow another attempt until the last one", () => {
        const policy = new RetryPolicy(MAX_ATTEMPTS, BASE_DELAY_MS);

        expect([1, 2, 3].map((attempt) => policy.allowsAnotherAttemptAfter(attempt))).toEqual([true, true, false]);
    });

    it("Should double the delay after each failed attempt", () => {
        const policy = new RetryPolicy(MAX_ATTEMPTS, BASE_DELAY_MS);

        expect([1, 2, 3].map((attempt) => policy.delayAfter(attempt))).toEqual([1000, 2000, 4000]);
    });
});
