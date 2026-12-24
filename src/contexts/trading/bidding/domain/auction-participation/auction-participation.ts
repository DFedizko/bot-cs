import { AggregateRoot } from "@/packages/building-blocks/aggregate-root";
import { Instant } from "@/packages/domain-primitives/instant";
import { AuctionId } from "./auction-id";
import { MaxBid } from "./max-bid";
import { CoinCent } from "@/contexts/trading/shared/domain/coin-cent";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { ParticipationEndedEvent } from "./events/participation-ended.event";
import type { ParticipationEnding } from "./participation-ending";

export type ParticipationPrimitives = { auctionId: number; accountId: number; maxBid: number; endsAt: number };

export class AuctionParticipation extends AggregateRoot<AuctionId> {
    private static readonly NO_GRACE_MS = 0;

    private constructor(
        id: AuctionId,
        private readonly accountId: AccountId,
        private readonly maxBid: MaxBid,
        private endsAt: Instant,
    ) {
        super(id);
    }

    static create(props: ParticipationPrimitives): AuctionParticipation {
        return AuctionParticipation.fromPrimitives(props);
    }

    static fromPrimitives(props: ParticipationPrimitives): AuctionParticipation {
        return new AuctionParticipation(
            new AuctionId(props.auctionId),
            new AccountId(props.accountId),
            CoinCent(props.maxBid),
            new Instant(props.endsAt),
        );
    }

    toPrimitives(): ParticipationPrimitives {
        return {
            auctionId: this.getId(),
            accountId: this.getAccountId(),
            maxBid: this.getMaxBid(),
            endsAt: this.endsAt.getValue(),
        };
    }

    extendTo(endsAt: number): boolean {
        const isLater = endsAt > this.endsAt.getValue();
        if (!isLater) return false;
        this.endsAt = new Instant(endsAt);
        return true;
    }

    isOverAt(now: number, graceMs: number = AuctionParticipation.NO_GRACE_MS): boolean {
        return now > this.endsAt.getValue() + graceMs;
    }

    end(ending: ParticipationEnding): void {
        this.record(new ParticipationEndedEvent(this.id, { accountId: this.getAccountId(), ending }));
    }

    getId(): number {
        return this.id.getValue();
    }

    getAccountId(): number {
        return this.accountId.getValue();
    }

    getMaxBid(): number {
        return this.maxBid.getAmount();
    }
}
