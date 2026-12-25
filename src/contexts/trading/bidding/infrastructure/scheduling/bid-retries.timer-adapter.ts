import type { Clock } from "@/packages/application/clock";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { type BidRetries, PostponeReason } from "../../application/place-bid/bid-retries";
import type { PlaceBidCommand } from "../../application/place-bid/place-bid.command";

export class BidRetriesTimerAdapter implements BidRetries {
    static readonly BLOCK_MS = 61_000;
    static readonly LOCK_MS = 3_000;
    private static readonly NOT_BLOCKED = 0;
    private readonly waiting = new Set<number>();
    private blockedUntil = BidRetriesTimerAdapter.NOT_BLOCKED;

    constructor(
        private readonly dispatcher: CommandDispatcher,
        private readonly timer: Timer,
        private readonly clock: Clock,
    ) {}

    schedule(bid: PlaceBidCommand, reason: PostponeReason): void {
        if (reason === PostponeReason.BLOCKED) this.noteBlock();
        if (this.waiting.has(bid.auctionId)) return;
        this.waiting.add(bid.auctionId);
        this.wait(bid, Math.max(BidRetriesTimerAdapter.LOCK_MS, this.blockLeftMs()));
    }

    private noteBlock(): void {
        if (this.blockLeftMs() > 0) return;
        this.blockedUntil = this.clock.now() + BidRetriesTimerAdapter.BLOCK_MS;
    }

    private blockLeftMs(): number {
        return this.blockedUntil - this.clock.now();
    }

    private wait(bid: PlaceBidCommand, delayMs: number): void {
        this.timer.defer(() => this.retry(bid), delayMs);
    }

    private retry(bid: PlaceBidCommand): void {
        const { auctionId, accountId } = bid;
        if (this.blockLeftMs() > 0) return this.wait(bid, this.blockLeftMs());
        this.waiting.delete(auctionId);
        void this.dispatcher.dispatch(bid, { auctionId, accountId });
    }
}
