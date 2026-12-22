import type { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { AuctionParticipationRepository } from "../../application/auction-participation.repository";
import type { AuctionId } from "../../domain/auction-participation/auction-id";
import {
    AuctionParticipation,
    type ParticipationPrimitives,
} from "../../domain/auction-participation/auction-participation";

export class AuctionParticipationRepositoryCached implements AuctionParticipationRepository {
    private readonly byAuction = new Map<number, ParticipationPrimitives>();

    constructor(private readonly persisted: AuctionParticipationRepository) {}

    async load(): Promise<void> {
        const participations = await this.persisted.findAll();
        participations.forEach((participation) => this.remember(participation));
    }

    async findByAuctionId(auctionId: AuctionId): Promise<AuctionParticipation | undefined> {
        const primitives = this.byAuction.get(auctionId.getValue());
        return primitives && AuctionParticipation.fromPrimitives(primitives);
    }

    async findManyByAccountId(accountId: AccountId): Promise<AuctionParticipation[]> {
        const participations = await this.findAll();
        return participations.filter((participation) => participation.getAccountId() === accountId.getValue());
    }

    async findAll(): Promise<AuctionParticipation[]> {
        return [...this.byAuction.values()].map((primitives) => AuctionParticipation.fromPrimitives(primitives));
    }

    async save(participation: AuctionParticipation): Promise<void> {
        try {
            await this.persisted.save(participation);
        } finally {
            this.remember(participation);
        }
    }

    async removeByAuctionId(auctionId: AuctionId): Promise<void> {
        await this.persisted.removeByAuctionId(auctionId);
        this.byAuction.delete(auctionId.getValue());
    }

    private remember(participation: AuctionParticipation): void {
        this.byAuction.set(participation.getId(), participation.toPrimitives());
    }
}
