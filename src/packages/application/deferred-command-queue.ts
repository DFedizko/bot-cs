import type { Command } from "../building-blocks/command";

export type DeferredCommand = { eventName: string; command: Command };

export interface DeferredCommandQueue {
    enqueue(deferred: DeferredCommand): void;
}
