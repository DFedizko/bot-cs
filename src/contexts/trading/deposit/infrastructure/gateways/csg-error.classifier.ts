import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { CsgRefusedError } from "../../application/csg-refused.error";
import { CsgUnavailableError } from "../../application/csg-unavailable.error";
import { CsgRateLimitedError } from "../../application/csg-rate-limited.error";

const UNKNOWN_REASON = "unknown error";
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;
const REFUSAL_STATUSES: readonly number[] = [HttpStatus.BAD_REQUEST, UNAUTHORIZED, FORBIDDEN, HttpStatus.NOT_FOUND];

export class CsgErrorClassifier {
    static async guard<T>(action: string, call: () => Promise<T>): Promise<T> {
        try {
            return await call();
        } catch (error: unknown) {
            throw CsgErrorClassifier.classify(action, error);
        }
    }

    private static classify(action: string, error: unknown): Error {
        const reason = error instanceof Error ? error.message : UNKNOWN_REASON;
        if (CsgErrorClassifier.isRefusal(error)) return new CsgRefusedError(action, reason);
        if (CsgErrorClassifier.isRateLimit(error)) return new CsgRateLimitedError(action, reason);
        return new CsgUnavailableError(action, reason);
    }

    private static isRefusal(error: unknown): boolean {
        return error instanceof HttpError && REFUSAL_STATUSES.includes(error.httpStatus);
    }

    private static isRateLimit(error: unknown): boolean {
        return error instanceof HttpError && error.httpStatus === HttpStatus.TOO_MANY_REQUESTS;
    }
}
