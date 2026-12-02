import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { CsgRefusedError } from "../../application/csg-refused.error";
import { CsgUnavailableError } from "../../application/csg-unavailable.error";

const UNKNOWN_REASON = "unknown error";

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
        return new CsgUnavailableError(action, reason);
    }

    private static isRefusal(error: unknown): boolean {
        return error instanceof HttpError && error.httpStatus === HttpStatus.BAD_REQUEST;
    }
}
