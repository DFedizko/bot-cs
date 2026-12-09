import type { Command } from "@/packages/building-blocks/command";

export type QueuedFact = { eventName: string; command: Command };

export interface FactQueue {
    enqueue(fact: QueuedFact): void;
}
