import type { Ticker } from "@/shared/lib/time/ticker";
import type { Cancel, PageClock } from "./ports/page-clock";

export class BotClock implements Ticker {
    private static readonly TICK_MS = 250;
    private readonly listeners = new Set<() => void>();
    private offset = 0;
    private lastNewsAt: number | null = null;
    private stopTicking: Cancel | null = null;

    constructor(private readonly page: PageClock) {}

    readonly now = (): number => this.page.elapsed() + this.offset;

    readonly subscribe = (onTick: () => void): Cancel => {
        this.listeners.add(onTick);
        this.stopTicking ??= this.page.every(BotClock.TICK_MS, () => this.tick());
        return () => this.unsubscribe(onTick);
    };

    hear(): void {
        this.lastNewsAt = this.now();
    }

    heardAt(): number {
        return this.lastNewsAt ?? this.now();
    }

    sync(botTime: number): void {
        this.offset = botTime - this.page.elapsed();
    }

    private tick(): void {
        this.listeners.forEach((listener) => listener());
    }

    private unsubscribe(onTick: () => void): void {
        this.listeners.delete(onTick);
        if (this.listeners.size > 0) return;
        this.stopTicking?.();
        this.stopTicking = null;
    }
}
