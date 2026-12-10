import { BaseError } from "../building-blocks/base-error";

export class ConcurrencyConflictError extends BaseError {
    constructor(streamId: string, expectedVersion: number) {
        super({
            message: `Stream "${streamId}" is no longer at version ${expectedVersion}`,
            code: "CONCURRENCY_CONFLICT",
        });
    }
}
