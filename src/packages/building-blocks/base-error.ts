export interface BaseErrorProps {
    message?: string;
    code?: string;
    cause?: unknown;
}

export class BaseError extends Error {
    readonly code?: string = "INTERNAL_SERVER_ERROR";

    constructor({ message = "Internal server error", code, cause }: BaseErrorProps) {
        super(message, cause === undefined ? undefined : { cause });
        this.code = code;
    }
}
