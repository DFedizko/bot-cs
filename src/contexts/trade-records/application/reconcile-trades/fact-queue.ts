import type { DeferredCommandQueue } from "@/packages/application/deferred-command-queue";

export interface FactQueue extends DeferredCommandQueue {
    whenIdle(): Promise<void>;
}
