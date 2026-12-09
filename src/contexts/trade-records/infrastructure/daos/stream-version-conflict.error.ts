import { BaseError } from "@/packages/building-blocks/base-error";

export class StreamVersionConflictError extends BaseError {
    constructor(streamId: string, expectedVersion: number) {
        super({
            message: `Stream "${streamId}" is no longer at version ${expectedVersion}`,
            code: "STREAM_VERSION_CONFLICT",
        });
    }
}
