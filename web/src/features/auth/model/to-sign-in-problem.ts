import type { SignInProblem } from "./sign-in-problem";

const PROBLEM_BY_ERROR: ReadonlyMap<string, SignInProblem> = new Map([
    ["account_not_allowed", "not-allowed"],
    ["access_denied", "cancelled"],
    ["unavailable", "unavailable"],
]);

export const toSignInProblem = (error: string | undefined): SignInProblem | null =>
    error === undefined ? null : (PROBLEM_BY_ERROR.get(error) ?? "failed");
