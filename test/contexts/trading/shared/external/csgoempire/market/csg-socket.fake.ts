// Docs: https://docs.csgoempire.com/reference/websocket-authentication.md and connecting-to-the-websocket.md,
// checked 2026-12-25: the server greets a guest, the client identifies, and item events need the filters first.
import type { CsgWsClient } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.ws-client";
import {
    initAuthenticatedFake,
    initGuestFake,
} from "@/contexts/trading/shared/infrastructure/controllers/__mocks__/init.mock";

export type CsgEvent = { event: string; payload: unknown };
type Callback = (payload: unknown) => void;

const ITEM_EVENTS = ["new_item", "auction_update", "deleted_item"];

export class CsgSocketFake implements CsgWsClient {
    private readonly callbacks = new Map<string, Callback[]>();
    private connected = false;
    private identified = false;
    private filtered = false;
    private held?: CsgEvent[];

    constructor(
        readonly accountId: number,
        private readonly name: string,
    ) {}

    on<T = unknown>(event: string, callback: (payload: T) => void): void {
        this.callbacks.set(event, [...(this.callbacks.get(event) ?? []), callback as Callback]);
        if (event === "init") queueMicrotask(() => this.connect());
    }

    emit(event: string): void {
        if (!this.connected) return;
        if (event === "filters") this.filtered = this.identified;
        if (event === "identify") this.welcome();
    }

    close(): void {
        this.disconnect();
    }

    connect(): void {
        this.connected = true;
        this.trigger("connect", undefined);
        this.trigger("init", structuredClone(initGuestFake));
    }

    disconnect(): void {
        this.connected = false;
        this.identified = false;
        this.filtered = false;
        this.trigger("disconnect", undefined);
    }

    retry(attempt: number): void {
        this.trigger("reconnect_attempt", attempt);
    }

    receive(event: string, payload: unknown): void {
        if (!this.identified || (ITEM_EVENTS.includes(event) && !this.filtered)) return;
        const received = { event, payload: structuredClone(payload) };
        if (this.held) return void this.held.push(received);
        this.trigger(event, received.payload);
    }

    holdEvents(): void {
        this.held = [];
    }

    releaseEvents(arrange: (held: CsgEvent[]) => CsgEvent[] = (held) => held): void {
        const held = this.held ?? [];
        this.held = undefined;
        arrange(held).forEach(({ event, payload }) => this.trigger(event, structuredClone(payload)));
    }

    private welcome(): void {
        this.identified = true;
        this.trigger("init", { ...initAuthenticatedFake, id: this.accountId, uid: this.accountId, name: this.name });
    }

    private trigger(event: string, payload: unknown): void {
        this.callbacks.get(event)?.forEach((callback) => callback(payload));
    }
}
