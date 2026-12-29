import { ValueObject } from "@/packages/building-blocks/value-object";

export type BiddingPausePrimitives = { paused: boolean; since: number | null };

export class BiddingPause extends ValueObject<BiddingPausePrimitives> {
    static none(): BiddingPause {
        return new BiddingPause({ paused: false, since: null });
    }

    static startedAt(since: number): BiddingPause {
        return new BiddingPause({ paused: true, since });
    }

    static unknown(): BiddingPause {
        return new BiddingPause({ paused: true, since: null });
    }

    isActive(): boolean {
        return this.value.paused;
    }

    switchTo(paused: boolean, at: number): BiddingPause {
        if (!paused) return BiddingPause.none();
        return this.value.since === null ? BiddingPause.startedAt(at) : this;
    }
}
