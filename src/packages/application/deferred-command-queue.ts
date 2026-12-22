import type { Command } from "../building-blocks/command";

export const CAUSED_BY = "causedBy";

export type DeferredCommand = { eventName: string; command: Command };

export interface DeferredCommandQueue {
    enqueue(deferred: DeferredCommand): void;
}
