import type { Event } from "@/packages/building-blocks/event";

export interface Announcer {
    announce(event: Event<unknown>): void;
}
