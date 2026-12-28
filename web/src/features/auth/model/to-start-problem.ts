import { HttpError } from "@/shared/lib/http/http-error";
import type { SignInProblem } from "./sign-in-problem";

const TOO_MANY_REQUESTS = 429;
const FIRST_SERVER_ERROR = 500;

export function toStartProblem(error: unknown): SignInProblem {
    if (!(error instanceof HttpError)) return "failed";
    if (error.status === TOO_MANY_REQUESTS) return "too-many-tries";
    return (error.status ?? FIRST_SERVER_ERROR) >= FIRST_SERVER_ERROR ? "unavailable" : "failed";
}
