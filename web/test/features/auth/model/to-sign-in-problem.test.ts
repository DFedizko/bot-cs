import { describe, expect, it } from "bun:test";
import { toSignInProblem } from "@/features/auth/model/to-sign-in-problem";

describe("toSignInProblem", () => {
    it.each([
        ["account_not_allowed", "not-allowed"],
        ["access_denied", "cancelled"],
        ["unavailable", "unavailable"],
        ["state_mismatch", "failed"],
        ["constructor", "failed"],
    ] as const)("Should read the error %s as %s", (error, problem) => {
        expect(toSignInProblem(error)).toBe(problem);
    });

    it("Should see no problem without an error", () => {
        expect(toSignInProblem(undefined)).toBeNull();
    });
});
