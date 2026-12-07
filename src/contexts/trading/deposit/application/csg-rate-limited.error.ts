import { CsgUnavailableError } from "./csg-unavailable.error";

export class CsgRateLimitedError extends CsgUnavailableError {
    static readonly RETRY_AFTER_MS = 60_000;
}
