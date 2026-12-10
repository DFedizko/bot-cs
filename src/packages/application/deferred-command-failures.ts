import type { DeferredCommand } from "./deferred-command-queue";

export type DeferredCommandFailure = {
    deferred: DeferredCommand;
    reason: string;
    attempts: number;
    firstFailedAt: number;
    lastFailedAt: number;
};

export interface DeferredCommandFailures {
    handOver(failure: DeferredCommandFailure): Promise<void>;
}
