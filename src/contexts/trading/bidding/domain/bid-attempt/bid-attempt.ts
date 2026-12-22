import { ValueObject } from "@/packages/building-blocks/value-object";
import type { Money } from "@/packages/domain-primitives/money";
import { CoinCent } from "@/contexts/trading/shared/domain/coin-cent";
import { RefusalVerdict } from "./refusal-verdict";

type BidRefusal = { nextBid: number; maxBid?: number; availableBalance: number };

export class BidAttempt extends ValueObject<{ bid: Money; position: number }> {
    static readonly MAX_ATTEMPTS = 10;
    private static readonly FIRST = 1;

    static first(bidValue: number): BidAttempt {
        return new BidAttempt({ bid: CoinCent(bidValue), position: BidAttempt.FIRST });
    }

    raiseTo(nextBid: number): BidAttempt {
        return new BidAttempt({ bid: CoinCent(nextBid), position: this.value.position + 1 });
    }

    judge({ nextBid, maxBid, availableBalance }: BidRefusal): RefusalVerdict {
        if (nextBid <= this.getBidValue()) return RefusalVerdict.NOT_HIGHER;
        if (maxBid === undefined) return RefusalVerdict.AUCTION_OVER;
        if (nextBid > maxBid) return RefusalVerdict.ABOVE_MAX;
        if (this.value.position >= BidAttempt.MAX_ATTEMPTS) return RefusalVerdict.TOO_MANY_ATTEMPTS;
        if (nextBid > availableBalance) return RefusalVerdict.UNAFFORDABLE;
        return RefusalVerdict.BID_AGAIN;
    }

    getBidValue(): number {
        return this.value.bid.getAmount();
    }
}
